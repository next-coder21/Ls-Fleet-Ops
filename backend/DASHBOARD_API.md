# Dashboard backend contract

The dashboard calls the following same-origin endpoints using the signed-in session cookie. The API gets the organization from that session. An all-depots view stays within the active organization.

| Request | Dashboard data |
| --- | --- |
| GET /api/v1/reports/operations?from=YYYY-MM-DD&to=YYYY-MM-DD | KPIs, shipment counts, fleet composition, maintenance summary, daily trends and allowed trip costs |
| GET /api/v1/trips?state=DISPATCHED&state=IN_PROGRESS&limit=10 | Active trip rows |
| GET /api/v1/trips?limit=10 | Recent trip rows |
| GET /api/v1/alerts?state=OPEN&state=ACKNOWLEDGED&limit=10 | Recent unresolved alerts |

## Report data

- Map KPI values by metric id. Available IDs include active_vehicles, registered_vehicles, active_trips, ready_shipments, open_exceptions, on_time_delivery_pct, fleet_utilization_pct, delivered_shipments and fuel_efficiency.
- A metric value is a decimal string or null. Use unavailable_reason for a missing ratio. The active vehicle count includes a numerator and denominator for the registered-fleet comparison.
- fleet_composition groups unarchived vehicles by recorded type. shipment_counts groups the selected created cohort by current state. daily_trend uses organization-local dates with shipment creation counts and utilization percentages.
- Active trips, ready shipments, open exceptions, fleet composition, and maintenance are current snapshots. The report period applies to deliveries, created shipment cohorts, utilization, fuel efficiency and costs. Dates are inclusive in the organization time zone, with a maximum of 366 days. Optional depot_id and vehicle_id filters must belong to the active organization.
- Utilization uses observed trip time divided by vehicle calendar time in the selected window, clipped at report time. Overlapping allocations are counted once. Available time uses vehicle creation and archival timestamps because the current schema has no separate availability history. Filtered shipment counts require a recorded trip link.
- On-time delivery uses completed deliveries with a commitment end time. Fuel efficiency uses matched fuel and measured trip distance and has units of km/L. Route delay, electric efficiency, and live GPS are outside these read endpoints.
- Admin and Manager accounts receive trip-level INR costs and a separate unlinked-cost total. Dispatcher and Viewer accounts receive the operational view with financial fields empty. Driver-only accounts receive 403 from the dashboard endpoints.

## Lists and errors

Trips support reference search with q, repeated state, vehicle_id, driver_id, planned start from/to, and created_at ordering. Alerts support repeated state, severity, and alert_type with opened_at ordering. Both accept limit from 1 to 100 and order asc or desc. Results have items and next_cursor. Keep the same filters and sort when following a cursor.

Use the unmodified session flow for a 401, show access denied for a 403, and expose retry on a 503. Successful empty responses use zero counts, empty collections, and null ratios where applicable.

## Local setup

From backend, initialize the auth tables first on a new database and then create the dashboard data tables.

```powershell
python -m app.modules.auth init-db
python -m app.modules.operations
python -m unittest discover -s tests -v
```

The operations command creates the read-side data foundation. Fleet, dispatch, maintenance and telemetry writers have their own delivery scope. The local demo tenant starts empty. Set OPERATIONS_CURSOR_SECRET to a shared random secret in the ignored backend environment when running multiple API workers or when cursors must survive a restart.
