# Study Tracker

A small full-stack app for tracking study tasks per course, run as a complete containerised stack:
a React client served by **nginx**, an **Express 5** API organised in routers with one central
error handler, and **MongoDB**, all started with one Docker Compose command.

- A **course** (e.g. "Web Programming", code `WEB101`) groups tasks.
- A **task** belongs to one course and has a status: `todo`, `doing` or `done`.

> Work in progress: this README is filled in step by step as the project grows.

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

_Details are added as the files are written._

## 4. Testing evidence

_Coming in a later step._

## 5. Reasoning questions

_Coming in a later step._

## 6. Self-study notes

_Coming in a later step._

## 7. Challenges faced

_Coming in a later step._
