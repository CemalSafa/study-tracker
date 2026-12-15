# Study Tracker

A small full-stack app for tracking study tasks per course, run as a complete containerised stack:
a React client served by **nginx**, an **Express 5** API organised in routers with one central
error handler, and **MongoDB**, all started with one Docker Compose command.

- A **course** (e.g. "Web Programming", code `WEB101`) groups tasks.
- A **task** belongs to one course and has a status: `todo`, `doing` or `done`.

## Contents

1. How to run the whole stack (Docker Compose)
2. How to run server and client without Docker (development)
3. File organisation
4. Testing evidence
5. Reasoning questions
6. Self-study notes
7. Challenges faced

## 1. How to run the whole stack (Docker Compose)

Requirements: Docker with Docker Compose v2 (`docker compose`). Nothing else: Node and MongoDB
run inside the containers.

```bash
git clone https://github.com/CemalSafa/study-tracker.git
cd study-tracker
cp .env.example .env          # then replace the placeholders (see the table below)
docker compose up -d --build
docker compose exec api node seed.js   # optional: example courses and tasks
```

Then open **http://localhost:8080** (or the port you chose as `HTTP_PORT`).

| Variable in `.env` | Used for |
| --- | --- |
| `MONGO_ROOT_USERNAME` | MongoDB root user, created on the first start; the API logs in with it |
| `MONGO_ROOT_PASSWORD` | Its password. Letters and digits only: it becomes part of the connection string |
| `MONGO_DB_NAME` | Name of the application's database (default `study-tracker`) |
| `HTTP_PORT` | Host port of nginx, the only published service (default `8080`) |

The three services in `compose.yaml`:

| Service | Built from | Published port | Notes |
| --- | --- | --- | --- |
| `nginx` | `client/` | `HTTP_PORT` → 80 | Serves the React build, forwards `/api/` to `api` |
| `api` | `server/` | none | Connects to `mongo:27017` with the root user (`authSource=admin`) |
| `mongo` | official `mongo` image | none | Authentication on, data in the named volume `mongo-data` |

**Waiting for MongoDB:** `mongo` has a healthcheck (`mongosh ... ping`), and `api` waits for it with
`depends_on: condition: service_healthy`. If MongoDB is still unreachable later, `server.js` exits
with code 1 and `restart: unless-stopped` starts the API again, until the connection succeeds.

The root user is only created when the volume is empty. After changing `MONGO_ROOT_USERNAME` or
`MONGO_ROOT_PASSWORD`, run `docker compose down -v` (this **deletes all data**) and start again.

Other useful commands:

```bash
docker compose ps             # state of the three services
docker compose logs -f api    # follow the API's log
docker compose down           # stop and remove the containers; the data stays in the volume
```

## 2. How to run server and client without Docker (development)

Requirements: Node.js (current LTS) and a MongoDB you can reach from your machine.

### MongoDB for development

Any local MongoDB works. One quick option is a throwaway container that is only reachable from
this computer (`127.0.0.1`):

```bash
docker run -d --name study-tracker-dev-mongo -p 127.0.0.1:27017:27017 mongo:8
```

### Server (API on http://localhost:3000)

```bash
cd server
cp .env.example .env      # then adjust MONGODB_URI if needed
npm install
npm run seed             # optional: adds example courses and tasks
npm run dev
```

`npm run seed` can be run again at any time: it only adds what is missing, so nothing is duplicated
and existing data is not changed.

**How environment variables are loaded:** with Node's built-in `--env-file` option
(`node --watch --env-file=.env server.js` in the `dev` script), not with dotenv.
Reasons: it is built into Node, so there is one dependency less; and it is only used by the
development script. `npm start` (used in the container) runs plain `node server.js`, so the
Docker image never needs a `.env` file: Compose supplies the variables.

`server/config.js` is the only file that reads `process.env`. If `MONGODB_URI` is missing it prints
which variable is missing and exits with code 1. The server listens only after the MongoDB connection
succeeds.

### Client (http://localhost:5173)

In a second terminal, while the server is running:

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. The client only uses relative URLs (`/api/...`). In development the Vite
proxy in `client/vite.config.js` forwards them to the API on port 3000, so the API must run on its
default port. In the Compose stack nginx does the same job.

## 3. File organisation

```
study-tracker/
  compose.yaml        three services: nginx (only published port), api, mongo (auth, named volume)
  .env.example        variables Compose reads from the root .env (copy to .env)
  server/             Express API (routers, middleware, config, models)
    config.js         the only file that reads process.env; validates and freezes the settings
    app.js            builds the Express app (middleware, routers, error handling); no listening
    server.js         entry point: connects to MongoDB, then listens on 0.0.0.0
    models/
      Course.js       course schema: name and code rules, unique index on code
      Task.js         task schema: title, course (reference), status, optional due date
      toJSON.js       shared by the schemas: responses show id instead of _id, and no __v
    routes/
      courses.js      router for /api/courses: list, read, create, update, delete
                      (a course that still has tasks is not deleted: 409)
      tasks.js        router for /api/tasks: the same five operations, plus status and course
                      filters and pagination on the list
    middleware/
      HttpError.js    error class with status, message and optional details; routes throw it
      notFound.js     after all routers: turns every unmatched URL into HttpError(404)
      errorHandler.js registered last: the only place that turns an error into a JSON response
    seed.js           adds example courses and tasks; safe to run repeatedly
    .env.example      variables for running the API without Docker
    Dockerfile        API image: pinned Node LTS, npm ci --omit=dev, NODE_ENV=production, user node
    .dockerignore     keeps node_modules and .env files out of the image
  client/             React app built with Vite, served by nginx
    vite.config.js    Vite settings, including the development proxy for /api
    Dockerfile        two stages: Node builds the app, then nginx with only the built files
    nginx.conf        serves the build (try_files falls back to index.html) and forwards /api/
                      to the api service, keeping the /api prefix and the client headers;
                      if the API is down, answers 502 in the API's JSON error shape
    .dockerignore     keeps node_modules, dist and .env files out of the image
    index.html        the single HTML page that loads the React app
    src/
      main.jsx        starts React and the router
      App.jsx         header and routes: / and /courses/:id
      api/
        request.js    the only file that calls fetch: parses JSON, throws the server's error message
        courses.js    one function per course request
        tasks.js      one function per task request
      components/
        ErrorMessage.jsx  shows a failed request to the user
        TaskSection.jsx   new-task form, list and page buttons, with the requests behind them
        TaskForm.jsx      form for a new task
        TaskFilters.jsx   status and course filter menus
        TaskItem.jsx      one task: status menu and delete button
        CourseForm.jsx    form for a new course
        Pagination.jsx    previous / next page buttons
      pages/
        TasksPage.jsx     all tasks with filters; the course list and the new-course form
        CoursePage.jsx    one course with its tasks; deletes the course
        NotFoundPage.jsx  any other URL
```

## 4. Testing evidence

All commands were run on Windows (Git Bash) against the running Compose stack, after
`docker compose down -v`, `docker compose up -d --build` and `docker compose exec api node seed.js`.
The outputs are copied unchanged, except that the `docker compose down` / `up` progress lines are
shortened to one line per container and step. `sed -n '1p;$p'` prints the status line and the last
line (the JSON body) of the response.

### 4.1 Only nginx publishes a port

```console
$ docker compose ps
NAME                    IMAGE                 COMMAND                  SERVICE   CREATED          STATUS                    PORTS
study-tracker-api-1     study-tracker-api     "docker-entrypoint.s…"   api       19 seconds ago   Up 12 seconds             3000/tcp
study-tracker-mongo-1   mongo:8.3.18          "docker-entrypoint.s…"   mongo     19 seconds ago   Up 18 seconds (healthy)   27017/tcp
study-tracker-nginx-1   study-tracker-nginx   "/docker-entrypoint.…"   nginx     19 seconds ago   Up 12 seconds             0.0.0.0:8080->80/tcp, [::]:8080->80/tcp
```

Only `nginx` has a host mapping (`0.0.0.0:8080->80/tcp`). `api` (`3000/tcp`) and `mongo`
(`27017/tcp`) only show their internal ports: they cannot be reached from the host.

### 4.2 Errors: always JSON in the same shape

Malformed JSON:

```console
$ curl -si -X POST http://localhost:8080/api/courses -H 'Content-Type: application/json' -d '{"name": "Web"' | sed -n '1p;$p'
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid JSON","details":[]}}
```

Malformed id:

```console
$ curl -si http://localhost:8080/api/courses/abc | sed -n '1p;$p'
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid id","details":[{"field":"_id","message":"Must be a valid id"}]}}
```

Unknown id (a valid id that does not exist):

```console
$ curl -si http://localhost:8080/api/courses/6b0000000000000000000000 | sed -n '1p;$p'
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Course not found","details":[]}}
```

Validation failure (all problems are reported at once):

```console
$ curl -si -X POST http://localhost:8080/api/tasks -H 'Content-Type: application/json' -d '{"title": "", "status": "later"}' | sed -n '1p;$p'
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Validation failed","details":[{"field":"title","message":"Title is required"},{"field":"course","message":"Course is required"},{"field":"status","message":"Status must be todo, doing or done"}]}}
```

Duplicate course code (`web101` is stored in upper case, so it collides with `WEB101`):

```console
$ curl -si -X POST http://localhost:8080/api/courses -H 'Content-Type: application/json' -d '{"name": "Web Again", "code": "web101"}' | sed -n '1p;$p'
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Duplicate value","details":[{"field":"code","message":"Already in use"}]}}
```

Deleting a course that still has tasks (WEB101):

```console
$ curl -si -X DELETE http://localhost:8080/api/courses/6b21913d931ac143c6ea4b7e | sed -n '1p;$p'
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Cannot delete a course that still has tasks","details":[]}}
```

Unknown URL:

```console
$ curl -si http://localhost:8080/api/unknown | sed -n '1p;$p'
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Cannot GET /api/unknown","details":[]}}
```

### 4.3 Listing: filters and pagination

Status filter:

```console
$ curl -s 'http://localhost:8080/api/tasks?status=done'
{"items":[{"id":"6b21913d931ac143c6ea4b85","title":"Review primary and foreign keys","course":{"id":"6b21913d931ac143c6ea4b84","name":"Database Systems","code":"DB201"},"status":"done","createdAt":"2026-12-15T19:13:01.490Z","updatedAt":"2026-12-15T19:13:01.490Z"},{"id":"6b21913d931ac143c6ea4b80","title":"Split the API into routers","course":{"id":"6b21913d931ac143c6ea4b7e","name":"Web Programming","code":"WEB101"},"status":"done","createdAt":"2026-12-15T19:13:01.483Z","updatedAt":"2026-12-15T19:13:01.483Z"},{"id":"6b21913d931ac143c6ea4b7f","title":"Read the Express routing guide","course":{"id":"6b21913d931ac143c6ea4b7e","name":"Web Programming","code":"WEB101"},"status":"done","createdAt":"2026-12-15T19:13:01.481Z","updatedAt":"2026-12-15T19:13:01.481Z"}],"page":1,"limit":10,"total":3}
```

Course filter (DB201):

```console
$ curl -s 'http://localhost:8080/api/tasks?course=6b21913d931ac143c6ea4b84'
{"items":[{"id":"6b21913d931ac143c6ea4b88","title":"Prepare for the final exam","course":{"id":"6b21913d931ac143c6ea4b84","name":"Database Systems","code":"DB201"},"status":"todo","dueDate":"2027-01-11T00:00:00.000Z","createdAt":"2026-12-15T19:13:01.494Z","updatedAt":"2026-12-15T19:13:01.494Z"},{"id":"6b21913d931ac143c6ea4b87","title":"Compare SQL and document databases","course":{"id":"6b21913d931ac143c6ea4b84","name":"Database Systems","code":"DB201"},"status":"todo","createdAt":"2026-12-15T19:13:01.493Z","updatedAt":"2026-12-15T19:13:01.493Z"},{"id":"6b21913d931ac143c6ea4b86","title":"Practise aggregation queries","course":{"id":"6b21913d931ac143c6ea4b84","name":"Database Systems","code":"DB201"},"status":"doing","createdAt":"2026-12-15T19:13:01.491Z","updatedAt":"2026-12-15T19:13:01.491Z"},{"id":"6b21913d931ac143c6ea4b85","title":"Review primary and foreign keys","course":{"id":"6b21913d931ac143c6ea4b84","name":"Database Systems","code":"DB201"},"status":"done","createdAt":"2026-12-15T19:13:01.490Z","updatedAt":"2026-12-15T19:13:01.490Z"}],"page":1,"limit":10,"total":4}
```

Page two with `limit=2` (newest first; `total` is the number of all matching tasks):

```console
$ curl -s 'http://localhost:8080/api/tasks?page=2&limit=2'
{"items":[{"id":"6b21913d931ac143c6ea4b8a","title":"Summarise process scheduling","course":{"id":"6b21913d931ac143c6ea4b89","name":"Operating Systems","code":"OS301"},"status":"doing","createdAt":"2026-12-15T19:13:01.496Z","updatedAt":"2026-12-15T19:13:01.496Z"},{"id":"6b21913d931ac143c6ea4b88","title":"Prepare for the final exam","course":{"id":"6b21913d931ac143c6ea4b84","name":"Database Systems","code":"DB201"},"status":"todo","dueDate":"2027-01-11T00:00:00.000Z","createdAt":"2026-12-15T19:13:01.494Z","updatedAt":"2026-12-15T19:13:01.494Z"}],"page":2,"limit":2,"total":12}
```

### 4.4 Persistence

```console
$ curl -s -X POST http://localhost:8080/api/tasks -H 'Content-Type: application/json' -d '{"title": "Survive a restart", "course": "6b21913d931ac143c6ea4b89"}'
{"id":"6b21914bed313deb07617062","title":"Survive a restart","course":{"id":"6b21913d931ac143c6ea4b89","name":"Operating Systems","code":"OS301"},"status":"todo","createdAt":"2026-12-15T19:13:15.339Z","updatedAt":"2026-12-15T19:13:15.339Z"}
```

```console
$ docker compose down
 Container study-tracker-nginx-1 Stopped 
 Container study-tracker-nginx-1 Removed 
 Container study-tracker-api-1 Stopped 
 Container study-tracker-api-1 Removed 
 Container study-tracker-mongo-1 Stopped 
 Container study-tracker-mongo-1 Removed 
 Network study-tracker_default Removed
```

```console
$ docker compose up -d
 Network study-tracker_default Created 
 Container study-tracker-mongo-1 Created 
 Container study-tracker-api-1 Created 
 Container study-tracker-nginx-1 Created 
 Container study-tracker-mongo-1 Started 
 Container study-tracker-mongo-1 Healthy 
 Container study-tracker-api-1 Started 
 Container study-tracker-nginx-1 Started
```

```console
$ curl -s 'http://localhost:8080/api/tasks?limit=1'
{"items":[{"id":"6b21914bed313deb07617062","title":"Survive a restart","course":{"id":"6b21913d931ac143c6ea4b89","name":"Operating Systems","code":"OS301"},"status":"todo","createdAt":"2026-12-15T19:13:15.339Z","updatedAt":"2026-12-15T19:13:15.339Z"}],"page":1,"limit":1,"total":13}
```

The task is still there, because MongoDB keeps its data in the named volume `mongo-data`, which
`docker compose down` does not remove; `docker compose down -v` also deletes the volume, so all
courses and tasks would be gone.

### 4.5 Refreshing a client route in the Compose stack

In the browser, http://localhost:8080 was opened, a course was opened through its link
(`/courses/<id>`), and the page was reloaded: the course page with its tasks appeared again, not a
404. The same request without a browser shows that nginx answers a path that is not a file with
`index.html` (thanks to `try_files`); React Router then shows the course page:

```console
$ curl -si http://localhost:8080/courses/6b21913d931ac143c6ea4b89 | sed -n '1p;/<title>/p'
HTTP/1.1 200 OK
    <title>Study Tracker</title>
```

### 4.6 Deliberate failure: the API is stopped

```console
$ docker compose stop api
 Container study-tracker-api-1 Stopping 
 Container study-tracker-api-1 Stopped
```

```console
$ curl -si http://localhost:8080/api/tasks | sed -n '1p;$p'
HTTP/1.1 502 Bad Gateway
{"error":{"status":502,"message":"The API is not available","details":[]}}
```

nginx is still running and accepts the request, but it cannot reach the `api` service, so it
answers **502 Bad Gateway**: the gateway (nginx) works, the server behind it does not answer.
nginx.conf turns this into the same JSON shape as the API's own errors, so the client can show the
message. The React pages themselves are still served (they are files in the nginx image).

```console
$ docker compose start api
 Container study-tracker-mongo-1 Waiting 
 Container study-tracker-mongo-1 Healthy 
 Container study-tracker-api-1 Starting 
 Container study-tracker-api-1 Started
```

```console
$ curl -si 'http://localhost:8080/api/tasks?limit=1' | sed -n '1p'
HTTP/1.1 200 OK
```

### 4.7 MongoDB requires authentication

Without a user, the command is refused:

```console
$ docker compose exec mongo mongosh study-tracker --quiet --eval 'db.tasks.countDocuments()'
MongoServerError: Command aggregate requires authentication
```

With the root user it works. The user name and password are read inside the container from the
variables Compose passed to it, so the password does not appear in the command or its output:

```console
$ docker compose exec mongo sh -c 'mongosh study-tracker --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "db.tasks.countDocuments()"'
13
```

(13 = the 12 seeded tasks plus the task created in 4.4.)

## 5. Reasoning questions

**1. Why are `app.js` and `server.js` separate?**
The server should be a separate file, because the server is started from there. Writing it into
`app.js` would make things confusing. In a test, `app.js` can be used without starting the server.

**2. Why must the error middleware be registered last, and what happens if it is registered before the routers?**
The error middleware is written last because of how the code works: Express runs the middleware in
order, one after the other. If the error middleware is written before the routers, an error that
happens in a router cannot reach it. Then the user gets an HTML error page instead of JSON.

**3. Why does refreshing `/courses/:id` give a 404 when the server only serves files, and how does `try_files` fix it?**
On the server there is no file called `/courses/123`; there is only one HTML file, `index.html`.
When the page is refreshed, the browser asks the server for this address, and because no such file
exists, the server answers 404. `try_files` sends `index.html` when the requested file does not
exist, and then React draws the course page.

**4. Why does the API connect to `mongo:27017` inside Compose, and why would `localhost:27017` fail?**
Inside the API container, `localhost` means the API container itself. MongoDB runs in a separate
container, so `localhost:27017` cannot find it, because MongoDB's address is different. `mongo` is
the service name in Compose, and the API reaches MongoDB with this name.

**5. Why must the database have no published port, and why is a host firewall rule not reliable protection for a port a container publishes?**
If the database port is published, everyone can reach the database, not only the API. But only the
API needs to reach it, so there is no reason to open it. A host firewall rule is not reliable
protection, because when Docker publishes a port it adds its own rules instead of following the
firewall's rules. So saying "I closed the port in the firewall" is not safe.

**6. Serving the React build from Express or from nginx: which would you choose for which kind of project?**
Serving it from Express means one box that does several jobs at the same time, and it is simple.
In a big project with many users, speed is needed, so nginx is the better choice, and the backend
should run separately. In this project, nginx serves the React files.

**7. What is the difference between `docker compose down` and `docker compose down -v`?**
The main difference is whether the persistent data (the volumes) is kept or not. `docker compose
down -v` deletes everything.

## 6. Self-study notes

### Waiting for MongoDB in Compose

`depends_on` alone only waits until the mongo container has *started*, not until MongoDB accepts
connections. This project uses **both** approaches: `mongo` has a healthcheck (`mongosh --eval
"db.adminCommand('ping').ok"` every 5 s), and `api` uses `depends_on: mongo: condition:
service_healthy`, so it is only started after the first successful ping. For the case that MongoDB
disappears later, `server.js` exits with code 1 when it cannot connect and `restart: unless-stopped`
starts the API again (tested: `RestartCount` went to 1 and the API connected once MongoDB was back).

### Pagination with Mongoose

The list query is `Task.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit)`,
and `Task.countDocuments(filter)` with the **same filter** gives `total`, so the client can compute
the number of pages; both run in parallel with `Promise.all`. A fixed sort is needed, otherwise
MongoDB may return the documents in a different order and a task could appear on two pages;
`_id` decides between equal `createdAt` values. `limit` has a maximum (50) because without one a
single request such as `?limit=1000000` makes the database read and the API send every document,
which costs memory and time and is an easy way to overload the server.

### Compose environment handling

`environment:` sets variables inside one container; this project uses it for the API's
`MONGODB_URI` and `PORT` and for mongo's `MONGO_INITDB_ROOT_*`. `env_file:` would copy every
variable of a file into the container; it is not used, so each container only gets what it needs
(e.g. the API never sees `HTTP_PORT`). `${VARIABLE}` **interpolation** happens earlier: when
Compose reads `compose.yaml`, it replaces `${...}` with values from the shell or from the `.env`
file next to `compose.yaml`. That root `.env` is read for interpolation only, it is not passed
into containers by itself. `${VAR:?message}` stops Compose when the variable is missing,
`${VAR:-default}` uses a default.

## 7. Challenges faced

- **nginx and a restarted API.** With a plain `proxy_pass http://api:3000`, nginx looks up the
  address of `api` only once, at start. If the API is not running yet nginx does not start, and
  after a restart the API may have a new address. Solution: `resolver 127.0.0.11` (Docker's DNS)
  and the address in a variable, so nginx looks it up again while running.
- **An HTML error page from nginx.** When the API was stopped, nginx answered with its own HTML
  502 page, while every other error is JSON. `error_page 502 504 = @api_unavailable` now returns
  the same JSON shape.
- **Waiting for MongoDB.** `depends_on` alone only waits until the mongo container has started, not until MongoDB accepts connections. A healthcheck
  with `condition: service_healthy` fixed the start order, and the restart policy covers MongoDB
  disappearing later (tested by stopping it and restarting the API).
- **The password inside the connection string.** The API's `MONGODB_URI` is built from the root
  user and password, so characters like `@`, `:` or `/` in the password would break it. The
  `.env.example` asks for letters and digits only. A related surprise: MongoDB only creates the
  root user when the volume is empty, so changing the password later needs `docker compose down -v`.
- **Deleting a course while a task is being created.** The 409 check ("still has tasks") and the
  delete are two separate steps, so a task created in between could lose its course. The task
  router checks the course again after saving (and removes the task if it is gone), and the course
  delete removes tasks created in that moment.
- **Keeping the list correct in React.** After changing a status or deleting the last task on the
  last page, the visible page could be wrong or empty. The list is now loaded again from the server
  after every change, and the page moves back if it no longer exists.
- **Testing inside the container.** `wget http://localhost:3000` inside the Alpine image failed with
  "connection refused" although the API was running: `localhost` resolved to the IPv6 address
  `::1`, while the API listens on IPv4 (`0.0.0.0`). Using `127.0.0.1` worked.
