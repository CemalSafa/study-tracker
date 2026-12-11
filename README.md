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

_Coming in a later step._

## 2. How to run server and client without Docker (development)

_Coming in a later step._

## 3. File organisation

```
study-tracker/
  compose.yaml        three services: nginx, api, mongo
  .env.example        variables Compose reads from the root .env
  server/             Express API (routers, middleware, config, models)
  client/             React app built with Vite, served by nginx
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
