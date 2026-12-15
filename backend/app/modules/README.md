# Domain modules

Place independently deployable business capabilities here, one module per bounded context (for example `identity`, `fleet`, `dispatch`, or `tracking`). A module owns its API schemas, application services, persistence adapters, background jobs, and tests. Cross-module calls must use explicit contracts rather than reach into another module's internals.

This feature-first boundary allows new teams or deployment workers to be added without turning `app/api` or `app/core` into a shared dumping ground.
