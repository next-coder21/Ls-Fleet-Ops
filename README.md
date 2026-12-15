# LsFleetOps

**Fleet & Logistics Operations Management System** — a self-hosted, multi-tenant road freight and fleet operations platform built as a modular monolith with a precision-engineered **CHROMA MOTION™ v1.0.0** frontend.

> *Quiet surfaces. Powerful signals. Intelligence in motion.*

---

## Table of Contents

- [Overview](#overview)
- [Monorepo Structure](#monorepo-structure)
- [Tech Stack](#tech-stack)
- [Implemented Features & Status](#implemented-features--status)
- [Authentication & API Surface](#authentication--api-surface)
- [Local Development Setup](#local-development-setup)
- [Design System (CHROMA MOTION™ v1.0.0)](#design-system-chroma-motion-v100)
- [Documentation Index](#documentation-index)

---

## Overview

LsFleetOps centralizes fleet availability, driver management, shipment registration, multi-stop trip planning, dispatch, live tracking, maintenance, fuel/energy efficiency, and operational reporting in a single workspace.

The repository is organized as a **monorepo** containing:
- **`frontend/`** — Next.js 16 (App Router) + TypeScript + custom CSS/Tailwind components.
- **`backend/`** — Modular FastAPI application with PostgreSQL/PostGIS persistence, Argon2id + opaque cookie sessions, and Valkey/Celery worker readiness.
- **`docs/`** — Architecture notes and the complete CHROMA MOTION™ v1.0.0 design system specification.
- **`Documents/`** — Authoritative product, SRS, HLD, LLD, ERD, API, Security, UI/UX, QA, and Task Breakdown specifications.

---

## Monorepo Structure

```text
Ls-Fleet-Ops/
├── AGENTS.md                         # Repository governance & design rules
├── .ux-profile.md                    # UI/UX quality & accessibility guardrails
├── .gitignore                        # Excludes .env, .venv, node_modules, .next, logs
├── README.md                         # This file
├── backend/
│   ├── AUTH.md                       # Local auth setup & seeding guide
│   ├── DASHBOARD_API.md              # Dashboard read API contracts
│   ├── requirements.txt              # Python dependencies
│   ├── app/
│   │   ├── main.py                   # FastAPI application composition
│   │   ├── core/config.py            # Environment & runtime configuration
│   │   ├── api/
│   │   │   ├── router.py             # Versioned /api/v1 router
│   │   │   └── routes/               # health.py, auth.py, operations.py
│   │   └── modules/
│   │       ├── auth/                 # Argon2id, opaque sessions, CSRF, schema.sql
│   │       └── operations/           # Reporting queries, cursor pagination, schema.sql
│   └── tests/
│       └── test_dashboard_report.py  # Backend operations reporting tests
├── frontend/
│   ├── package.json                  # Next.js 16.5.1, React 19.3.1, TypeScript 5.9.3
│   ├── public/                       # Static assets (fleet-sign-in-hero.jpg, etc.)
│   └── src/
│       ├── app/                      # App Router pages (/, /dashboard)
│       ├── design-system/tokens/     # CHROMA MOTION semantic CSS tokens (theme.css)
│       ├── lib/api/auth.ts           # Typed same-origin auth API client
│       └── features/
│           ├── auth/                 # LoginScreen & BrandMark
│           └── dashboard/            # SuperAdminDashboard (Fleet Operations Command)
├── docs/
│   ├── architecture/PROJECT_STRUCTURE.md
│   └── design-system/                # CHROMA_MOTION.md, COLOR_SYSTEM.md, DESIGN_DECISIONS.md, etc.
└── Documents/                        # Authoritative v1.0 .docx specifications
```

---

## Tech Stack

### Frontend
- **Framework:** Next.js `16.5.1` (App Router, Turbopack)
- **UI Library:** React `19.3.1` + TypeScript `5.9.3` (custom accessible components; no shadcn/ui)
- **Styling & Typography:** CSS Modules + Tailwind CSS `4.3.3` + `Geist` & `Geist Mono`

### Backend
- **API:** FastAPI `0.168.1`, Uvicorn `0.57.0`, Pydantic `2.14.4`, Pydantic Settings `2.16.4`
- **Security:** `argon2-cffi` `25.1.0`, opaque database-backed sessions (`HttpOnly`, `SameSite=Lax`), CSRF double-submit header (`X-CSRF-Token`)
- **Database & Spatial:** PostgreSQL + SQLAlchemy `2.1.10`, Alembic `1.20.1`, `psycopg[binary]` `3.3.10`, GeoAlchemy2 `0.21.0`
- **Workers & Optimization:** Celery `5.7.0`, Redis/Valkey `6.4.0`, Google OR-Tools `9.15.6755`

---

## Implemented Features & Status

### Backend (`backend/`)
- **Health:** `GET /api/v1/health/live`
- **Authentication & Tenant Sessions (`/api/v1/auth`):**
  - Login, current session inspection, tenant/organization switching, and logout
  - Argon2id password verification, idle (`30m`) & absolute (`12h`) session expiry, CSRF protection
  - CLI helpers: `python -m app.modules.auth init-db` and `seed-local-admin`
- **Operations Read API (`/api/v1`):**
  - `GET /api/v1/reports/operations` — KPIs, shipment counts, fleet composition, maintenance summary, daily trends, and role-scoped INR costs
  - `GET /api/v1/trips` & `GET /api/v1/alerts` — keyset cursor-paginated queries with organization scoping
  - Unit tests in `backend/tests/test_dashboard_report.py`

### Frontend (`frontend/`)
- **Login Screen (`/`):**
  - Split-canvas layout with animated fleet telemetry KPI cards (rolling Active Vehicles count, On-Time Delivery ring, 5-second Electric/Diesel/Petrol efficiency & CO₂ cycle with synchronized vertical slide transitions)
  - Email/password validation, password visibility toggle, organization selector when multiple memberships exist, and `signIn`/`readSession`/`signOut` integration
- **Super Admin Dashboard (`/dashboard` & post-login view):**
  - Sticky top bar (`⌘K` search, notifications, `+ Quick Action`, date/time, account menu with `Sign out`)
  - Compact sticky sidebar with 12 operational navigation items and `System Health · All Systems Operational` (`CHROMA MOTION™ v1.0.0`)
  - Command grid with KPIs, `Fleet Health` donut, `Vehicle Status`, tabbed `Fleet Overview` hero panel, `Live Tracking` map preview (`V-0842` Route Deviation), `Fleet Composition`, `Operations Trend` multi-series chart, and `Recent Alerts`

---

## Authentication & API Surface

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/v1/health/live` | `GET` | API liveness check |
| `/api/v1/auth/login` | `POST` | Authenticate user & establish opaque session cookie |
| `/api/v1/auth/session` | `GET` | Read active session & tenant context |
| `/api/v1/auth/logout` | `POST` | Revoke session (requires `X-CSRF-Token`) |
| `/api/v1/reports/operations` | `GET` | Organization-scoped operational KPIs & trends |
| `/api/v1/trips` | `GET` | Cursor-paginated active & recent trips |
| `/api/v1/alerts` | `GET` | Cursor-paginated open & acknowledged alerts |

See [backend/AUTH.md](backend/AUTH.md) and [backend/DASHBOARD_API.md](backend/DASHBOARD_API.md) for full request/response contracts.

---

## Local Development Setup

### 1. Backend (FastAPI)

Create `backend/.env` (never commit secrets) with your local PostgreSQL and Valkey URLs:

```env
DATABASE_URL=postgresql+psycopg://postgres:postgres@127.0.0.1:5432/fleetops
VALKEY_URL=redis://127.0.0.1:6379/0
AUTH_LOCAL_DEMO=true
OPERATIONS_CURSOR_SECRET=change-me-in-local-env
```

Activate the virtual environment, install dependencies, initialize the database, seed the local admin, and start Uvicorn:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

python -m app.modules.auth init-db
python -m app.modules.operations
python -m app.modules.auth seed-local-admin

python -m unittest discover -s tests -v
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

> Default seeded local admin email: `superadmin@example.test` (organization: `Fleet Ops Demo`).

### 2. Frontend (Next.js)

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` (or `http://localhost:3000/dashboard` for direct dashboard preview).

To run checks:

```powershell
cd frontend
npm run lint
npm run build
```

---

## Design System (CHROMA MOTION™ v1.0.0)

All UI work is governed by **CHROMA MOTION™ v1.0.0** ([docs/design-system/CHROMA_MOTION.md](docs/design-system/CHROMA_MOTION.md)):
- **Core palette:** Titanium (`#EEEDE9`), Ceramic (`#FAFAF7`), Silver (`#DDDFDA`), Carbon (`#20231F`), Mineral (`#747970`), Graphite (`#303530`), plus chromatic signals (`Volt #B6FF38`, `Pink #FF429E`, `Red #FF473D`, `Blue #6681FF`, `Cyan #55E7D6`, `Amber #FFC857`).
- **Governance & Exceptions:** Approved design decisions and temporary visual overrides (`CM-007`, `CM-008`) are tracked in [docs/design-system/DESIGN_DECISIONS.md](docs/design-system/DESIGN_DECISIONS.md).

---

## Documentation Index

### Design & Architecture (`docs/`)
- [Project Structure](docs/architecture/PROJECT_STRUCTURE.md)
- [CHROMA MOTION™ Specification](docs/design-system/CHROMA_MOTION.md)
- [Color System](docs/design-system/COLOR_SYSTEM.md)
- [Typography](docs/design-system/TYPOGRAPHY.md)
- [Layout Standards](docs/design-system/LAYOUT_STANDARDS.md)
- [Motion Standards](docs/design-system/MOTION_STANDARDS.md)
- [Design Decisions](docs/design-system/DESIGN_DECISIONS.md)
- [Design Checklist](docs/design-system/DESIGN_CHECKLIST.md)

### Product & Engineering Specifications (`Documents/`)
- `Documents/FleetOps_Project_Scope_v1.0.docx`
- `Documents/FleetOps_Software_Requirements_Specification_v1.0.docx`
- `Documents/FleetOps_High_Level_Design_v1.0.docx`
- `Documents/FleetOps_Low_Level_Design_v1.0.docx`
- `Documents/FleetOps_Database_Architecture_ERD_v1.0.docx`
- `Documents/FleetOps_API_Specification_v1.0.docx`
- `Documents/FleetOps_Security_Architecture_Regulatory_Compliance_v1.0.docx`
- `Documents/FleetOps_UI_UX_Design_Specification_v1.0.docx`
- `Documents/FleetOps_Development_Task_Breakdown_v1.0.docx`
- `Documents/FleetOps_Testing_Strategy_Quality_Assurance_v1.0.docx`
