from datetime import datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path

from app.api.routes.auth import AuthError

from .contracts import Metric, OperationsReport

REPORT_SQL = Path(__file__).with_name("report.sql").read_text(encoding="utf-8")
COST_SQL = """
    SELECT e.trip_id, sum(e.amount) AS amount
    FROM expenses e JOIN vehicles v
        ON v.organization_id = e.organization_id AND v.id = e.vehicle_id
    LEFT JOIN trips t ON t.organization_id = e.organization_id AND t.id = e.trip_id
    WHERE e.organization_id = %(org)s AND e.state = 'ACTIVE'
      AND e.expense_date BETWEEN %(start)s AND %(end)s
      AND (%(vehicle)s::uuid IS NULL OR e.vehicle_id = %(vehicle)s)
      AND (%(depot)s::uuid IS NULL OR coalesce(t.depot_id, v.depot_id) = %(depot)s)
      AND (e.trip_id IS NULL OR (t.state <> 'CANCELLED' AND EXISTS (
          SELECT 1 FROM reservations r WHERE r.organization_id = e.organization_id
              AND r.trip_id = e.trip_id AND r.vehicle_id = e.vehicle_id
      )))
    GROUP BY e.trip_id ORDER BY e.trip_id
"""


def date_bounds(connection, tz, start, end, *, max_days=None):
    if ((start and end and start > end)
            or (max_days and (end - start).days >= max_days)):
        raise AuthError(422, "INVALID_DATE_RANGE", "Choose a valid date range within 366 days.")
    try:
        next_day = end + timedelta(days=1) if end else None
    except OverflowError:
        raise AuthError(422, "INVALID_DATE_RANGE", "Choose an earlier end date.") from None
    return connection.execute(
        """
        SELECT (%s::date::timestamp AT TIME ZONE %s) AS lower,
               (%s::date::timestamp AT TIME ZONE %s) AS upper
        """,
        (start, tz, next_day, tz),
    ).fetchone()


def ratio(name, numerator, denominator, *, unit="percent", factor=100, unavailable="NO_DENOMINATOR"):
    value = None
    if denominator and numerator is not None:
        value = (Decimal(numerator) * factor / Decimal(denominator)).quantize(Decimal("0.01"))
    return Metric(id=name, value=value, unit=unit, numerator=numerator, denominator=denominator,
                  unavailable_reason=unavailable if value is None else None)


def verify_scope(connection, org, depot, vehicle):
    if depot and not connection.execute(
        "SELECT 1 FROM depots WHERE organization_id = %s AND id = %s", (org, depot)
    ).fetchone():
        raise AuthError(404, "NOT_FOUND", "Depot not found.")
    if vehicle and not connection.execute(
        "SELECT 1 FROM vehicles WHERE organization_id = %s AND id = %s", (org, vehicle)
    ).fetchone():
        raise AuthError(404, "NOT_FOUND", "Vehicle not found.")


def report(connection, session, roles, start, end, depot, vehicle):
    org, tz = session["organization_id"], session["timezone"]
    verify_scope(connection, org, depot, vehicle)
    bounds = date_bounds(connection, tz, start, end, max_days=366)
    as_of = datetime.now(timezone.utc)
    today = connection.execute("SELECT (%s::timestamptz AT TIME ZONE %s)::date AS date",
                               (as_of, tz)).fetchone()["date"]
    params = {
        **bounds, "upper": min(bounds["upper"], as_of), "org": org, "tz": tz,
        "depot": depot, "vehicle": vehicle, "start": start, "end": end,
        "today": today, "as_of": as_of,
    }
    data = connection.execute(REPORT_SQL, params).fetchone()

    metrics = [Metric(id=name, value=data[name], unit="count") for name in (
        "registered_vehicles", "active_trips", "ready_shipments", "open_exceptions",
    )]
    metrics += [
        Metric(id="active_vehicles", value=data["active_vehicles"], unit="count",
               numerator=data["active_vehicles"], denominator=data["registered_vehicles"]),
        Metric(id="delivered_shipments", value=data["delivered"], unit="count"),
        Metric(id="delivered_without_commitment", value=data["delivered"] - data["committed"], unit="count"),
        ratio("on_time_delivery_pct", data["on_time"], data["committed"]),
        ratio("fleet_utilization_pct", data["occupied"], data["available"]),
        ratio("fuel_efficiency", data["fuel_distance"], data["fuel_liters"], unit="km/L", factor=1,
              unavailable="MISSING_DISTANCE" if data["fuel_trips"] else "MISSING_FUEL"),
    ]
    costs = []
    unlinked = None
    if roles & {"ADMIN", "MANAGER"}:
        all_costs = connection.execute(COST_SQL, params).fetchall()
        costs = [cost for cost in all_costs if cost["trip_id"] is not None]
        unlinked = next((cost["amount"] for cost in all_costs if cost["trip_id"] is None), Decimal(0))

    return OperationsReport(
        period={"start": start, "end": end, "timezone": tz},
        as_of=as_of,
        metrics=metrics,
        shipment_counts=data["shipment_counts"],
        fleet_composition=data["fleet_composition"],
        trip_costs=costs,
        unlinked_cost_amount=unlinked,
        maintenance={"due": data["due"], "overdue": data["overdue"]},
        daily_trend=[
            point if point["date"] <= today.isoformat() else {**point, "shipments_created": None}
            for point in data["daily_trend"]
        ],
    )
