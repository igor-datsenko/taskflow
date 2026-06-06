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

Prisma is configured in `apps/api/prisma/schema.prisma` with a PostgreSQL datasource. The schema currently contains only the minimal `User` placeholder and `UserRole` enum required for future authentication work.

Configuration is centralized through `@nestjs/config`. Required environment variables are validated at startup so missing or invalid runtime configuration fails fast.

Swagger/OpenAPI is available at `/api/docs`, with the raw OpenAPI document at `/api/docs-json`.

Request validation is configured globally with Nest's `ValidationPipe` using whitelist, forbidden non-whitelisted properties, and transformation. A global HTTP exception filter returns consistent error responses with status code, message, error, timestamp, and request path.

## Authentication Foundation

Authentication is implemented as a dedicated `AuthModule` under `apps/api/src/modules/auth`. It owns registration, login, refresh, logout, and current-user endpoints.

The `UsersModule` under `apps/api/src/modules/users` provides reusable user access logic through a service and repository. It exposes a minimal protected `GET /api/users/me` endpoint for the current user profile.

JWT access tokens use Passport JWT through a reusable `JwtAuthGuard` and `JwtStrategy`. Access tokens contain `sub`, `email`, and `role`; refresh tokens contain `sub` and `type: "refresh"`. Refresh token persistence and blacklisting are intentionally deferred.

The shared `CurrentUser` decorator reads the authenticated user from the request and keeps protected controllers free from raw request handling.

This foundation intentionally avoids authorization policies, workspace logic, project logic, task logic, realtime features, and AI features.
