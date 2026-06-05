# TaskFlow

TaskFlow is a collaborative project and task management platform inspired by Trello, Jira, and Linear.

This repository contains the initial monorepo foundation plus backend infrastructure for future business modules. Authentication, authorization, workspaces, projects, tasks, realtime features, and AI features are intentionally not implemented yet.

## Technology Stack

- Monorepo: npm workspaces
- Backend: NestJS, TypeScript, Prisma
- Frontend: Angular and TypeScript
- Database: PostgreSQL via Docker Compose
- Shared contracts: TypeScript package
- Tooling: ESLint, Prettier, EditorConfig
- API documentation: Swagger/OpenAPI

## Repository Structure

```text
taskflow/
├── apps/
│   ├── api/
│   └── web/
├── packages/
│   └── shared/
├── docker/
├── docs/
├── docker-compose.yml
├── package.json
└── tsconfig.base.json
```

## Local Development

Prerequisites:

- Node.js 20.19 or newer
- npm 10 or newer
- Docker and Docker Compose

Install dependencies:

```bash
npm install
```

Copy environment variables:

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
```

Backend environment variables:

```env
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://taskflow:taskflow@localhost:5432/taskflow
JWT_ACCESS_SECRET=change-me-access-secret
JWT_REFRESH_SECRET=change-me-refresh-secret
WEB_ORIGIN=http://localhost:4200
```

Start PostgreSQL:

```bash
docker compose up -d
```

Generate Prisma client:

```bash
npm run prisma:generate
```

Run database migrations:

```bash
npm run prisma:migrate
```

Start the API and web app:

```bash
npm run dev
```

Start only the API:

```bash
npm run dev:api
```

The API runs on `http://localhost:3000`.
The Angular app runs on `http://localhost:4200`.

## API URLs

Health check:

```bash
curl http://localhost:3000/api/health
```

Expected response:

```json
{
  "status": "ok",
  "service": "taskflow-api",
  "timestamp": "2026-06-05T19:45:00.000Z"
}
```

Swagger UI:

```text
http://localhost:3000/api/docs
```

OpenAPI JSON:

```text
http://localhost:3000/api/docs-json
```

## Available npm Scripts

```bash
npm run dev
npm run dev:api
npm run dev:web
npm run build
npm run lint
npm run format
npm run format:check
npm run prisma:generate
npm run prisma:migrate
npm run prisma:studio
```
