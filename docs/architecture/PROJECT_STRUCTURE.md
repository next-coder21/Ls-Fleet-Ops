# Project structure

LsFleetOps uses a feature-first frontend and modular FastAPI backend so a screen or business capability can grow without forcing a single shared layer to grow indefinitely.

## Frontend

- `src/app/` owns routes and application composition only.
- `src/features/<feature>/` owns feature UI, state, copy, and feature-specific contracts. The sign-in screen begins in `features/auth`.
- `src/design-system/tokens/` is the only source for CHROMA MOTION visual tokens. Components consume semantic tokens rather than hardcoded values.
- Future `src/design-system/primitives/` is for reusable accessible controls; promote a feature component only after a second verified use case.
- Future `src/lib/api/` is the typed HTTP boundary. Feature UI must not embed raw service URLs.

## Backend

- `app/main.py` composes the application only.
- `app/api/` contains versioned HTTP routing and must stay thin.
- `app/core/` contains cross-cutting configuration and infrastructure.
- `app/modules/<bounded-context>/` will own each domain capability end to end: contracts, services, persistence, workers, and tests.

The liveness endpoint is `GET /api/v1/health/live`. Password authentication lives under `/api/v1/auth` and stores sessions in PostgreSQL. See [backend authentication setup](../../backend/AUTH.md) for local configuration and seeding.

## Scaling intent

Vertically, feature modules isolate expensive work so route planning, tracking, and reporting can receive their own caches, database indexes, and worker queues. Horizontally, the FastAPI API is stateless; instances can be replicated behind a load balancer while workers use Valkey for coordinated background tasks. PostgreSQL remains the system of record and later read replicas or partitioning can be introduced behind module repositories.
