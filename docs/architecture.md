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

Prisma is configured in `apps/api/prisma/schema.prisma` with a PostgreSQL datasource. The schema contains users, workspace membership, workspace invitation, project, and project membership models.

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

The core hierarchy is:

```text
Workspace
└── Projects
    └── ProjectMembers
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

Projects are containers inside workspaces for future boards, tasks, comments, attachments, and activity logs. Project keys are unique inside a workspace and immutable after creation.

Project membership is separate from workspace membership:

- A workspace member is not automatically a member of every project.
- A project member must already be a workspace member.
- Listing projects returns only projects where the current user has a `ProjectMember` record.
- Creating a project automatically adds the creator as project `OWNER`.

## Project Roles

Project authorization uses the `ProjectRole` enum:

- `OWNER`: full project control, including archiving and owner-only member role changes.
- `EDITOR`: can update project metadata and manage project membership, except owner-only role changes.
- `VIEWER`: can read project details and member lists.

`WorkspaceRole` and `ProjectRole` model different scopes. `WorkspaceRole` controls workspace-level actions such as workspace updates, invitations, and whether a user can create projects. `ProjectRole` controls access inside a single project after the project membership has been granted.

Safety rules:

- Workspace `VIEWER` users cannot create projects.
- Project `VIEWER` users have read-only project access.
- Only project `OWNER` users can archive projects.
- The last project owner cannot be removed.
- The last project owner cannot be downgraded.

This foundation intentionally avoids board logic, task logic, comments, attachments, email sending, realtime features, and AI features.
