# TaskFlow

TaskFlow is a collaborative project and task management platform inspired by Trello, Jira, and Linear.

This repository contains the monorepo foundation, authentication infrastructure, workspace management, project management, and backend work-management foundations for boards, sprints, and task statuses. Tasks, realtime features, and AI features are intentionally not implemented yet.

## Technology Stack

- Monorepo: npm workspaces
- Backend: NestJS, TypeScript, Prisma
- Frontend: Angular, Angular Material, Tailwind CSS, and TypeScript
- Database: PostgreSQL via Docker Compose
- Shared contracts: TypeScript package
- Tooling: ESLint, Prettier, EditorConfig
- API documentation: Swagger/OpenAPI

## UI Foundation

The web app uses Angular standalone components with a split UI strategy:

- Angular Material: dialogs, menus, form fields, inputs, snackbars, progress indicators, and other complex interaction components.
- Tailwind CSS: layout, spacing, responsive behavior, cards, board surfaces, typography, and color utilities.

Shared UI components live under `apps/web/src/app/shared/ui`:

- `button`: variant button with `primary`, `secondary`, `danger`, and `ghost` styles plus loading/disabled states.
- `card`: reusable surface for workspaces, projects, tasks, and sprint cards.
- `badge`: compact status/key/role label.
- `page-header`: consistent page title, eyebrow, description, and action slot.
- `empty-state`: reusable no-data state with optional action content.
- `loading-state`: Material spinner based loading state.
- `error-state`: retryable error display.
- `confirm-dialog`: Material dialog for destructive confirmations.

Application layout components live under `apps/web/src/app/layout`:

- `app-shell`: authenticated application frame.
- `sidebar`: responsive workspace/project navigation with active route highlighting.
- `topbar`: page title, current user menu, and future search/notifications/profile extension point.

Design tokens are centralized in `apps/web/src/app/shared/ui/theme-tokens.ts`, exposed as CSS custom properties in `apps/web/src/styles.css`, and mapped into `tailwind.config.js` for future theme expansion. `ThemeService` currently applies the persisted light theme and keeps a dark-mode entry point ready for later implementation.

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

## Projects API

Project endpoints require a JWT access token and live inside a workspace:

```text
Authorization: Bearer ACCESS_TOKEN
```

Create a project:

```bash
curl -X POST http://localhost:3000/api/workspaces/WORKSPACE_ID/projects \
  -H "Authorization: Bearer ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "TaskFlow Platform",
    "key": "TASKFLOW",
    "description": "Main platform development"
  }'
```

Project endpoints:

```text
POST   /api/workspaces/:workspaceId/projects
GET    /api/workspaces/:workspaceId/projects
GET    /api/workspaces/:workspaceId/projects/:projectId
PATCH  /api/workspaces/:workspaceId/projects/:projectId
DELETE /api/workspaces/:workspaceId/projects/:projectId
```

Project member endpoints:

```text
GET    /api/workspaces/:workspaceId/projects/:projectId/members
POST   /api/workspaces/:workspaceId/projects/:projectId/members
PATCH  /api/workspaces/:workspaceId/projects/:projectId/members/:memberId
DELETE /api/workspaces/:workspaceId/projects/:projectId/members/:memberId
```

Project keys are immutable after creation, must be uppercase, and are unique inside a workspace. Examples: `TASKFLOW`, `CRM`, `MOBILE`.

Project roles:

```text
OWNER
EDITOR
VIEWER
```

Project permissions:

- Workspace `OWNER`, `ADMIN`, and `MEMBER` users can create projects.
- Workspace `VIEWER` users cannot create projects.
- Creating a project automatically adds the creator as project `OWNER`.
- Creating a project automatically creates a default `Main Board` and default statuses: `To Do`, `In Progress`, and `Done`.
- Project `VIEWER` users have read-only project access.
- Project `EDITOR` users can update project metadata and manage project members.
- Project `OWNER` users have full project access, including archiving and owner-only member role changes.
- Only users who are already workspace members can be added to a project.
- The last project owner cannot be removed or downgraded.
- `DELETE /projects/:projectId` archives the project by setting `isArchived = true`.

## Work Management API

Work-management endpoints require project membership and live under a project:

```text
Authorization: Bearer ACCESS_TOKEN
```

Board endpoints:

```text
POST   /api/workspaces/:workspaceId/projects/:projectId/boards
GET    /api/workspaces/:workspaceId/projects/:projectId/boards
GET    /api/workspaces/:workspaceId/projects/:projectId/boards/:boardId
PATCH  /api/workspaces/:workspaceId/projects/:projectId/boards/:boardId
DELETE /api/workspaces/:workspaceId/projects/:projectId/boards/:boardId
POST   /api/workspaces/:workspaceId/projects/:projectId/boards/:boardId/set-default
```

Sprint endpoints:

```text
POST   /api/workspaces/:workspaceId/projects/:projectId/sprints
GET    /api/workspaces/:workspaceId/projects/:projectId/sprints
GET    /api/workspaces/:workspaceId/projects/:projectId/sprints/:sprintId
PATCH  /api/workspaces/:workspaceId/projects/:projectId/sprints/:sprintId
DELETE /api/workspaces/:workspaceId/projects/:projectId/sprints/:sprintId
POST   /api/workspaces/:workspaceId/projects/:projectId/sprints/:sprintId/start
POST   /api/workspaces/:workspaceId/projects/:projectId/sprints/:sprintId/complete
```

Task status endpoints:

```text
POST   /api/workspaces/:workspaceId/projects/:projectId/statuses
GET    /api/workspaces/:workspaceId/projects/:projectId/statuses
PATCH  /api/workspaces/:workspaceId/projects/:projectId/statuses/:statusId
DELETE /api/workspaces/:workspaceId/projects/:projectId/statuses/:statusId
POST   /api/workspaces/:workspaceId/projects/:projectId/statuses/reorder
```

Task endpoints:

```text
POST   /api/workspaces/:workspaceId/projects/:projectId/tasks
GET    /api/workspaces/:workspaceId/projects/:projectId/tasks
GET    /api/workspaces/:workspaceId/projects/:projectId/tasks/:taskId
PATCH  /api/workspaces/:workspaceId/projects/:projectId/tasks/:taskId
DELETE /api/workspaces/:workspaceId/projects/:projectId/tasks/:taskId
POST   /api/workspaces/:workspaceId/projects/:projectId/tasks/:taskId/move
POST   /api/workspaces/:workspaceId/projects/:projectId/tasks/:taskId/assignees
DELETE /api/workspaces/:workspaceId/projects/:projectId/tasks/:taskId/assignees/:userId
```

Task list filters:

```text
statusId
sprintId
assigneeId
priority
search
includeArchived=false
```

Work-management behavior:

- Boards are project work views. They do not own tasks.
- Tasks belong directly to projects, reference a task status, and may optionally reference a sprint.
- Task ordering inside a status column is stored in `position`.
- Assigned task users must already be project members.
- `DELETE /tasks/:taskId` archives the task by setting `archivedAt`.
- `DELETE /boards/:boardId` archives the board instead of hard deleting it.
- Only one board should be default inside a project. Setting a board as default clears the previous default.
- Sprints support `PLANNED`, `ACTIVE`, `COMPLETED`, and `CANCELLED`.
- Only one sprint can be `ACTIVE` inside a project.
- Completing a sprint sets `status = COMPLETED` and `completedAt` to the current date.
- Task statuses are project-local and ordered.
- Default task statuses cannot be deleted.
- The last final task status cannot be deleted or unset.
- Project `VIEWER` users can read boards, sprints, statuses, and tasks but cannot manage them.
- Project `EDITOR` users can create and update boards, manage sprints/statuses, and create/update/move/assign/archive tasks.
- Project `OWNER` users have full access, including board archiving.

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
http://localhost:4200/workspaces/:workspaceId/projects
http://localhost:4200/workspaces/:workspaceId/projects/new
http://localhost:4200/workspaces/:workspaceId/projects/:projectId
http://localhost:4200/workspaces/:workspaceId/projects/:projectId/board
http://localhost:4200/workspaces/:workspaceId/projects/:projectId/tasks/:taskId
http://localhost:4200/workspaces/:workspaceId/projects/:projectId/settings
http://localhost:4200/workspaces/:workspaceId/projects/:projectId/members
http://localhost:4200/invitations/accept?token=INVITATION_TOKEN
```

Frontend workspace behavior:

- `/workspaces` lists only workspaces where the current user is a member.
- `/workspaces/new` creates a workspace and redirects to its detail page.
- Workspace detail pages show workspace metadata and links to the workspace project list.
- Settings allow `OWNER` and `ADMIN` users to edit workspace name and description.
- Only `OWNER` users see the delete workspace action.
- Members and invitations pages hide management controls when the current user lacks permission, but backend permissions remain authoritative.

Frontend project behavior:

- `/workspaces/:workspaceId/projects` lists only projects where the current user is a project member.
- `/workspaces/:workspaceId/projects/new` creates a project and redirects to its detail page.
- Project keys are uppercase, immutable, and unique inside a workspace.
- Project detail pages show metadata, project role, member count, and a link to the project board.
- Project board pages show task statuses as columns, task cards inside each status, create-task controls, filters, and simple move controls.
- Task detail pages show full task metadata, editing controls, archive action, and assignee management.
- Project settings allow `OWNER` and `EDITOR` users to edit metadata.
- Only project `OWNER` users see the archive action.
- Project members pages allow `OWNER` and `EDITOR` users to add workspace members to a project.
- Only project `OWNER` users can change project member roles or remove project members.
- Project `VIEWER` users see read-only project, board, task, and member screens.

Project roles are scoped to a single project:

```text
OWNER  - full project access, including archive and member role changes
EDITOR - edit project metadata and add project members
VIEWER - read-only project access
```

Local project testing flow:

```text
1. Register or log in.
2. Create or open a workspace.
3. Open /workspaces/:workspaceId/projects.
4. Create a project with a key such as TASKFLOW.
5. Open the project detail page.
6. Open the Board page.
7. Create a task and confirm it appears in the selected status column.
8. Open the task detail page, edit task fields, assign project members, and archive tasks.
9. Move tasks between status columns using the card move controls.
10. Filter tasks by status, sprint, assignee, priority, and search text.
11. Edit project metadata from Settings as OWNER or EDITOR.
12. Add existing workspace members from Members.
13. Assign OWNER, EDITOR, or VIEWER project roles.
14. Confirm VIEWER users see read-only project, board, and task UI.
15. Archive the project from Settings as OWNER.
```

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

## Web Work Management UI

Protected project board routes:

```text
/workspaces/:workspaceId/projects/:projectId/board
/workspaces/:workspaceId/projects/:projectId/boards
/workspaces/:workspaceId/projects/:projectId/boards/new
/workspaces/:workspaceId/projects/:projectId/boards/:boardId/settings
```

Protected project sprint routes:

```text
/workspaces/:workspaceId/projects/:projectId/sprints
/workspaces/:workspaceId/projects/:projectId/sprints/new
/workspaces/:workspaceId/projects/:projectId/sprints/:sprintId
/workspaces/:workspaceId/projects/:projectId/sprints/:sprintId/edit
```

Board management supports listing boards, creating boards, editing board name and description, setting the default board, and archiving boards. VIEWER users can view boards only, EDITOR users can create and edit boards, and OWNER users can additionally set defaults and archive boards.

Sprint management supports grouped sprint lists for active, planned, completed, and cancelled sprints. EDITOR and OWNER users can create, edit, start, complete, and cancel sprints. VIEWER users can only view sprint data. Completed and cancelled sprints are shown as read-only in the edit UI.

The board page supports task views for all tasks, backlog tasks, active sprint tasks, and selected sprint tasks. Backlog tasks are tasks with no `sprintId`. Active sprint tasks are tasks assigned to the sprint whose status is `ACTIVE`. Selected sprint tasks are filtered by the chosen sprint ID. Task create and edit forms allow assigning a task to a planned or active sprint, or choosing `No sprint / Backlog` to leave or move the task in the backlog.
