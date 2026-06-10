# TaskFlow Architecture

TaskFlow is planned as a modular monolith that can scale toward service extraction when domain and operational boundaries are proven.

## Planned Architecture

- Modular Monolith: the NestJS backend will be organized into explicit modules with clear domain boundaries.
- Domain-Driven Design principles: future features should model business concepts around bounded contexts and avoid leaking persistence details into application workflows.
- Future extraction to microservices: modules with stable contracts and independent scaling needs can later be extracted into services.
- Angular frontend: the browser application owns user interaction, routing, and presentation concerns.
- NestJS backend: the API owns application workflows, validation, documentation, and coordination with persistence.
- PostgreSQL database: PostgreSQL is the primary relational database for local development and future production environments.
- Shared contracts package: `packages/shared` provides common TypeScript contracts used by apps without introducing business logic.

## Backend Infrastructure

The API has a dedicated infrastructure layer under `apps/api/src/infrastructure`. The initial database infrastructure exposes a global `PrismaModule` and `PrismaService`, which owns Prisma Client lifecycle hooks for connecting on module init and disconnecting on module destroy.

Prisma is configured in `apps/api/prisma/schema.prisma` with a PostgreSQL datasource. The schema contains users, workspace membership, workspace invitation, project, project membership, board, sprint, and task status models.

Configuration is centralized through `@nestjs/config`. Required environment variables are validated at startup so missing or invalid runtime configuration fails fast.

Swagger/OpenAPI is available at `/api/docs`, with the raw OpenAPI document at `/api/docs-json`.

Request validation is configured globally with Nest's `ValidationPipe` using whitelist, forbidden non-whitelisted properties, and transformation. A global HTTP exception filter returns consistent error responses with status code, message, error, timestamp, and request path.

## Authentication Foundation

Authentication is implemented as a dedicated `AuthModule` under `apps/api/src/modules/auth`. It owns registration, login, refresh, logout, and current-user endpoints.

The `UsersModule` under `apps/api/src/modules/users` provides reusable user access logic through a service and repository. It exposes a minimal protected `GET /api/users/me` endpoint for the current user profile.

JWT access tokens use Passport JWT through a reusable `JwtAuthGuard` and `JwtStrategy`. Access tokens contain `sub`, `email`, and `role`; refresh tokens contain `sub` and `type: "refresh"`. Refresh token persistence and blacklisting are intentionally deferred.

The shared `CurrentUser` decorator reads the authenticated user from the request and keeps protected controllers free from raw request handling.

## Workspace Domain

Workspaces are the first core business domain. A workspace groups project and future task data behind membership-based authorization.

The persistence model contains:

- `Workspace`: workspace identity, name, unique slug, optional description, creator, and timestamps.
- `WorkspaceMember`: join model between `User` and `Workspace`, with a workspace-specific role.
- `WorkspaceInvitation`: pending invite record with normalized email, role, unique token, expiration, optional acceptance timestamp, and inviter.
- `Project`: workspace-scoped project identity, immutable key, optional presentation metadata, archived state, creator, and timestamps.
- `ProjectMember`: join model between `User` and `Project`, with a project-specific role.
- `Board`: project-scoped view configuration for Kanban, Scrum, roadmap, or backlog-style work views.
- `Sprint`: project-scoped planning timebox with planned, active, completed, and cancelled lifecycle states.
- `TaskStatus`: project-scoped ordered status definition for future tasks.
- `Task`: project-owned work item with status, optional sprint, priority, position, due date, creator, archive timestamp, and timestamps.
- `TaskAssignee`: join model between `Task` and `User` for project-member task assignment.

The core hierarchy is:

```text
Workspace
└── Projects
    ├── ProjectMembers
    ├── Boards
    ├── Sprints
    ├── TaskStatuses
    └── Tasks
```

Workspace slugs are generated from names and kept unique. Workspace membership is unique per `(workspaceId, userId)`. Active duplicate invitations for the same workspace/email are rejected in application logic because Prisma does not directly model PostgreSQL partial unique constraints.

## Workspace Roles

Workspace authorization uses the `WorkspaceRole` enum:

- `OWNER`: full workspace control, including deletion.
- `ADMIN`: workspace management without owner-only destructive authority.
- `MEMBER`: can access workspace details and member lists.
- `VIEWER`: can access workspace details and member lists.

The creator of a workspace is automatically added as an `OWNER` member.

## Membership Authorization

Workspace endpoints are protected by JWT authentication and then enforce workspace membership rules in `WorkspacesService`.

Authorization levels:

- Member required: read workspace details and list members.
- Owner or admin required: update workspace, change member roles, remove members, create invitations, and list invitations.
- Owner required: delete workspace.

Safety rules:

- Admins cannot remove owners.
- The last owner cannot be removed.
- The last owner cannot be downgraded to another role.
- Non-members receive forbidden access for existing workspaces.

## Invitation Flow

Owners and admins can create invitations for a normalized lowercase email address and a target workspace role. Invitation tokens are generated server-side, expire after seven days, and are returned in API responses for local development. Email delivery is intentionally not implemented yet.

Accepting an invitation requires JWT authentication. The authenticated user's email must match the invitation email. A valid, unexpired, unaccepted invitation creates a `WorkspaceMember` record and marks the invitation as accepted.

## Project Domain

Projects are containers inside workspaces for boards, sprints, task statuses, tasks, and future comments, attachments, and activity logs. Project keys are unique inside a workspace and immutable after creation.

Project membership is separate from workspace membership:

- A workspace member is not automatically a member of every project.
- A project member must already be a workspace member.
- Listing projects returns only projects where the current user has a `ProjectMember` record.
- Creating a project automatically adds the creator as project `OWNER`.
- Creating a project automatically creates a default `Main Board` and default task statuses: `To Do`, `In Progress`, and `Done`.

## Work Management Foundation

The work-management foundation provides backend task management while keeping boards as project work views.

Project-owned work-management entities:

- `Board`: a view of project work. Boards do not own tasks and do not form a task container.
- `Sprint`: an optional planning timebox that tasks may reference.
- `TaskStatus`: an ordered workflow state that tasks reference.
- `Task`: project-owned work item with a status, optional sprint, priority, position, due date, creator, archive timestamp, and assignees.

Future task ownership is intentionally designed as:

```text
Project
├── Boards
├── Sprints
├── TaskStatuses
└── Tasks
```

Task relationship rules:

- Tasks belong directly to `Project`.
- Tasks reference one `TaskStatus`.
- Tasks may optionally reference one `Sprint`.
- Tasks do not belong directly to a `Board`.
- Task ordering inside a status column is stored in `position`.
- Task assignees must be project members.

Board rules:

- A project can have multiple boards.
- Board names are unique inside a project.
- Only one board should be default inside a project.
- Deleting a board archives it by setting `isArchived = true`.

Sprint rules:

- A project can have many sprints.
- Only one sprint can be `ACTIVE` inside a project.
- Completing a sprint sets `status = COMPLETED` and `completedAt` to the current date.
- Deleting a sprint marks it `CANCELLED`.

Task status rules:

- Each project owns its own statuses.
- Statuses are ordered by the `order` field.
- Only one status should be default inside a project.
- The default status cannot be deleted.
- The last final status cannot be deleted or unset.

Task rules:

- Only project `OWNER` and `EDITOR` users can create, update, move, assign, and archive tasks.
- Project `VIEWER` users are read-only.
- Archived tasks are hidden from list responses unless explicitly requested.
- Moving a task reorders positions inside affected statuses.

## Project Roles

Project authorization uses the `ProjectRole` enum:

- `OWNER`: full project control, including archiving and owner-only member role changes.
- `EDITOR`: can update project metadata and manage project membership, except owner-only role changes.
- `VIEWER`: can read project details and member lists.

`WorkspaceRole` and `ProjectRole` model different scopes. `WorkspaceRole` controls workspace-level actions such as workspace updates, invitations, and whether a user can create projects. `ProjectRole` controls access inside a single project after the project membership has been granted.

Safety rules:

- Workspace `VIEWER` users cannot create projects.
- Project `VIEWER` users have read-only project access.
- Project `VIEWER` users have read-only access to boards, sprints, task statuses, and tasks.
- Only project `OWNER` users can archive projects.
- The last project owner cannot be removed.
- The last project owner cannot be downgraded.

This foundation intentionally avoids comments, attachments, email sending, notifications, realtime features, AI features, and frontend UI for boards, sprints, task statuses, and tasks.
