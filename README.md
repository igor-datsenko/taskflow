# TaskFlow

TaskFlow is a collaborative project and task management platform inspired by Trello, Jira, and Linear.

This repository contains the initial monorepo foundation plus authentication infrastructure for future business modules. Workspaces, projects, tasks, realtime features, and AI features are intentionally not implemented yet.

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
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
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

Local development URLs:

```text
Angular app: http://localhost:4200
API base URL: http://localhost:3000/api
Swagger UI: http://localhost:3000/api/docs
OpenAPI JSON: http://localhost:3000/api/docs-json
```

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

## Authentication

Auth endpoints are available under `/api/auth`.

Register:

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "StrongPassword123!",
    "firstName": "John",
    "lastName": "Doe"
  }'
```

Login:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "StrongPassword123!"
  }'
```

Refresh tokens:

```bash
curl -X POST http://localhost:3000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "REFRESH_TOKEN"
  }'
```

Logout is currently stateless and does not persist or blacklist refresh tokens:

```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "REFRESH_TOKEN"
  }'
```

Use the access token as a Bearer token for protected endpoints:

```bash
curl http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer ACCESS_TOKEN"
```

The same current-user profile is also available at:

```text
GET /api/users/me
```

## Workspace API

Workspace endpoints require a JWT access token:

```text
Authorization: Bearer ACCESS_TOKEN
```

Create a workspace:

```bash
curl -X POST http://localhost:3000/api/workspaces \
  -H "Authorization: Bearer ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Workspace",
    "description": "Optional description"
  }'
```

List workspaces for the current user:

```bash
curl http://localhost:3000/api/workspaces \
  -H "Authorization: Bearer ACCESS_TOKEN"
```

Get, update, and delete a workspace:

```text
GET    /api/workspaces/:workspaceId
PATCH  /api/workspaces/:workspaceId
DELETE /api/workspaces/:workspaceId
```

Workspace member endpoints:

```text
GET    /api/workspaces/:workspaceId/members
PATCH  /api/workspaces/:workspaceId/members/:memberId
DELETE /api/workspaces/:workspaceId/members/:memberId
```

Invitation endpoints:

```text
POST /api/workspaces/:workspaceId/invitations
GET  /api/workspaces/:workspaceId/invitations
POST /api/workspaces/invitations/accept
```

Create an invitation:

```bash
curl -X POST http://localhost:3000/api/workspaces/WORKSPACE_ID/invitations \
  -H "Authorization: Bearer ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "person@example.com",
    "role": "MEMBER"
  }'
```

Invitation responses include the token for local development. Email sending is not implemented yet.

Accept an invitation:

```bash
curl -X POST http://localhost:3000/api/workspaces/invitations/accept \
  -H "Authorization: Bearer ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "token": "INVITATION_TOKEN"
  }'
```

Workspace roles:

```text
OWNER
ADMIN
MEMBER
VIEWER
```

Permissions:

- Members can view workspace details and member lists.
- Owners and admins can update workspaces, manage member roles, remove members, and manage invitations.
- Only owners can delete workspaces.
- Admins cannot remove owners.
- The last owner cannot be removed or downgraded.

## Frontend Authentication Flow

The Angular app has authentication routes at:

```text
http://localhost:4200/login
http://localhost:4200/register
http://localhost:4200/dashboard
http://localhost:4200/workspaces
```

Frontend auth behavior:

- Register and login call the API endpoints under `http://localhost:3000/api/auth`.
- Successful auth responses store the current user, access token, and refresh token in `localStorage`.
- The dashboard and workspace routes are protected; unauthenticated users are redirected to `/login`.
- Login and register redirect to `/workspaces` by default, or to a valid `returnUrl` when present.
- Refreshing the browser restores auth state from `localStorage`.
- API requests receive `Authorization: Bearer ACCESS_TOKEN`, except login and register.
- A `401` response clears local auth state and redirects to `/login`.
- Logout calls `/api/auth/logout` when a refresh token exists, then clears local state.

Local storage keys:

```text
taskflow.accessToken
taskflow.refreshToken
taskflow.user
taskflow.pendingInvitationToken
```

## Frontend Workspace Routes

The Angular app includes workspace management routes:

```text
http://localhost:4200/workspaces
http://localhost:4200/workspaces/new
http://localhost:4200/workspaces/:workspaceId
http://localhost:4200/workspaces/:workspaceId/settings
http://localhost:4200/workspaces/:workspaceId/members
http://localhost:4200/workspaces/:workspaceId/invitations
http://localhost:4200/invitations/accept?token=INVITATION_TOKEN
```

Frontend workspace behavior:

- `/workspaces` lists only workspaces where the current user is a member.
- `/workspaces/new` creates a workspace and redirects to its detail page.
- Workspace detail pages show workspace metadata and a placeholder for future projects.
- Settings allow `OWNER` and `ADMIN` users to edit workspace name and description.
- Only `OWNER` users see the delete workspace action.
- Members and invitations pages hide management controls when the current user lacks permission, but backend permissions remain authoritative.

Local invitation accept flow:

```text
1. Create an invitation from /workspaces/:workspaceId/invitations.
2. Copy the generated local accept link, for example /invitations/accept?token=TOKEN.
3. Register or log in as the invited email address.
4. Open the accept link.
5. After acceptance, return to /workspaces to see the invited workspace.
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
npm run test
npm run prisma:generate
npm run prisma:migrate
npm run prisma:studio
```
