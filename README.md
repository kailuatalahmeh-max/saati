# Saati (ساعاتي)

[العربية](README.ar.md)

A personal app that records your working hours and calculates your overtime and what it is worth.

> **Status:** early development. Clocking in and out works for a single local user (there is no sign-in yet); the other features below are not built yet. The name is provisional.

## The idea

You press one button when you start work and another when you finish. The app works out your overtime hours and their value from your salary. The record is your own, separate from any company system, and is not official proof of hours worked.

## Planned features

- Clock in and out with one button
- Set your salary, working days per month and working hours per day
- Edit clock-in and clock-out times, and add a past day
- Keep the original values whenever a time is edited by hand
- Monthly summary with PDF or Excel export

## How overtime is calculated

- Hourly rate = salary ÷ (working days per month × working hours per day)
- Overtime hours = hours worked that day − required hours
- Overtime value = overtime hours × hourly rate (overtime is paid at the normal rate)

**Example:** with a salary of 3000, 26 days and 8 hours, the hourly rate is 14.42. Two overtime hours are worth 28.85 (only the final result is rounded).

The full work rules, data model and technical decisions are in the [Arabic README](README.ar.md).

## Tech stack

| Part | Technology |
| --- | --- |
| Web app | React, Vite, TypeScript, Zustand, Axios |
| API | NestJS |
| Database | PostgreSQL 17 in Docker, with Prisma |

Planned: installable web app (PWA), and sign-in with a JWT in an httpOnly cookie.

## Getting started

You need Node.js 22.12+, 24 or 26+, and Docker running.

```sh
git clone https://github.com/kailuatalahmeh-max/saati.git
cd saati
npm install
npm run setup
cp backend/.env.example backend/.env
npm run db:up
npm run db:migrate
npm run dev
```

| Service | Address |
| --- | --- |
| Web app | http://localhost:5173 |
| API health check | http://localhost:3000/api/health |
| PostgreSQL | `localhost:5433` |

The web app forwards `/api` requests to the API. The credentials in `docker-compose.yml` and `.env.example` are for local development only.

## Commands

Run these from the project root:

| Command | What it does |
| --- | --- |
| `npm run setup` | Install backend and frontend packages |
| `npm run dev` | Start the API and web app |
| `npm run build` | Build both for production |
| `npm run db:up` | Start PostgreSQL |
| `npm run db:down` | Stop PostgreSQL and keep its data |
| `npm run db:migrate` | Create and apply migrations, then regenerate the Prisma client |
| `npm run db:studio` | Browse the data |

To change the database, edit `backend/prisma/schema.prisma` and run `npm run db:migrate`.

## Tests

Run these from `backend`:

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests |
| `npm run test:e2e` | End-to-end tests (the database must be running) |
| `npm run lint` | Lint the code |

## Roadmap

- [ ] Database and calculations
- [x] Clock in and out, with duplicates prevented
- [ ] Overtime calculation, with tests
- [ ] History and manual editing
- [ ] Monthly summary and export
