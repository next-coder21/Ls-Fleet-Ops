# Local authentication

The FastAPI auth endpoints are under /api/v1/auth. The Next.js sign-in page sends requests through its same-origin rewrite. Start the API on loopback at port 8000, or set FLEETOPS_BACKEND_URL in frontend/.env.local to the loopback URL you use.

From the backend directory, with its virtual environment active, install requirements and configure DATABASE_URL and VALKEY_URL in the ignored .env file. Create the configured PostgreSQL database before initializing the tables.

```powershell
python -m app.modules.auth init-db
```

On a local machine, set AUTH_LOCAL_DEMO=true in backend/.env and seed the tenant-scoped Admin. The command prompts for a password without saving it in the environment file.

```powershell
python -m app.modules.auth seed-local-admin
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Sign in as superadmin@example.test. The Admin belongs to the Fleet Ops Demo organization.

The API supports login, current session, tenant switching, and logout. Sessions expire after 30 minutes of inactivity or 12 hours total by default. Use AUTH_IDLE_MINUTES and AUTH_MAX_MINUTES to configure them. For non-demo deployments, leave AUTH_LOCAL_DEMO disabled and set AUTH_ORIGIN to the exact HTTPS origin used by the browser. Session mutations require the fleet_csrf cookie value in the X-CSRF-Token header.
