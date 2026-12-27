# Sa3ati

React (Vite) + NestJS + PostgreSQL, with Prisma. PostgreSQL runs in Docker.

## Setup

Requires Node 22.18+ and Docker.

```sh
npm install
npm run setup                               # install backend and frontend
cp backend/.env.example backend/.env
npm run db:up                               # start PostgreSQL
npm run db:migrate                          # apply migrations
npm run dev                                 # start API and web app
```

- Web: http://localhost:5173 (proxies `/api` to the backend)
- API: http://localhost:3000/api/health
- PostgreSQL: `localhost:5433` (5433 avoids clashing with other local databases)

## Changing the database

Edit `backend/prisma/schema.prisma`, then:

```sh
npm run db:migrate
```

It asks for a migration name, then regenerates the Prisma client in `backend/src/generated` (not committed).
`npm run db:studio` opens a data browser.

## Tests

Run in `backend`: `npm test` (unit) and `npm run test:e2e` (needs the database).
