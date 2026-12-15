from contextlib import contextmanager
from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Query, Request

from app.api.routes.auth import AuthError, AuthRoute, SESSION_COOKIE
from app.modules.auth.contracts import AuthFailure
from app.modules.auth.database import database
from app.modules.auth.sessions import active_session
from app.modules.operations.contracts import (
    Alert, AlertState, OperationsReport, Page, Severity, Trip, TripState,
)
from app.modules.operations.cursors import decode_cursor, encode_cursor
from app.modules.operations.reports import date_bounds, report


class OperationsRoute(AuthRoute):
    unavailable_message = "Dashboard data is temporarily unavailable."


router = APIRouter(tags=["operations"], route_class=OperationsRoute, responses={
    401: {"model": AuthFailure}, 403: {"model": AuthFailure},
    422: {"model": AuthFailure}, 503: {"model": AuthFailure},
})

OFFICE_ROLES = {"ADMIN", "MANAGER", "DISPATCHER", "VIEWER"}
ATTENTION_SUBJECTS = """
    (upper(a.subject_type) = 'TRIP' AND EXISTS (
        SELECT 1 FROM trips t WHERE t.organization_id = a.organization_id AND t.id = a.subject_id
    )) OR (upper(a.subject_type) = 'VEHICLE' AND EXISTS (
        SELECT 1 FROM vehicles v WHERE v.organization_id = a.organization_id AND v.id = a.subject_id
    )) OR (upper(a.subject_type) = 'SHIPMENT' AND EXISTS (
        SELECT 1 FROM shipments s WHERE s.organization_id = a.organization_id AND s.id = a.subject_id
    )) OR (upper(a.subject_type) = 'MAINTENANCE_SCHEDULE' AND EXISTS (
        SELECT 1 FROM maintenance_schedules m WHERE m.organization_id = a.organization_id AND m.id = a.subject_id
    )) OR (upper(a.subject_type) = 'INCIDENT' AND EXISTS (
        SELECT 1 FROM incidents i WHERE i.organization_id = a.organization_id AND i.id = a.subject_id
    ))
"""


@contextmanager
def operations_read(request):
    with database() as connection:
        connection.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY")
        session = active_session(connection, request.cookies.get(SESSION_COOKIE), lock=False)
        if not session:
            raise AuthError(401, "UNAUTHENTICATED", "Sign in to continue.")
        membership_roles = connection.execute(
            """SELECT role_code FROM membership_roles WHERE organization_id = %s AND membership_id = %s""",
            (session["organization_id"], session["membership_id"]),
        ).fetchall()
        roles = {role["role_code"] for role in membership_roles}
        if not roles & OFFICE_ROLES:
            raise AuthError(403, "FORBIDDEN", "Your account cannot view this dashboard.")
        yield connection, session, roles


@router.get("/reports/operations", response_model=OperationsReport, responses={404: {"model": AuthFailure}})
def operations_report(
    request: Request,
    start: Annotated[date, Query(alias="from")],
    end: Annotated[date, Query(alias="to")],
    depot_id: UUID | None = None,
    vehicle_id: UUID | None = None,
):
    with operations_read(request) as (connection, session, roles):
        return report(connection, session, roles, start, end, depot_id, vehicle_id)


@router.get("/trips", response_model=Page[Trip])
def list_trips(
    request: Request,
    q: Annotated[str | None, Query(max_length=100)] = None,
    state: Annotated[list[TripState] | None, Query()] = None,
    vehicle_id: UUID | None = None,
    driver_id: UUID | None = None,
    start: Annotated[date | None, Query(alias="from")] = None,
    end: Annotated[date | None, Query(alias="to")] = None,
    sort: Literal["created_at"] = "created_at",
    order: Literal["asc", "desc"] = "desc",
    limit: Annotated[int, Query(ge=1, le=100)] = 25,
    cursor: Annotated[str | None, Query(max_length=512)] = None,
):
    with operations_read(request) as (connection, session, _):
        org = session["organization_id"]
        context = [org, session["membership_id"], "trips", q, sorted(set(state or [])),
                   vehicle_id, driver_id, start, end, sort, order]
        timestamp, last_id = decode_cursor(cursor, context)
        bounds = date_bounds(connection, session["timezone"], start, end)
        modifier = "<" if order == "desc" else ">"
        direction = "DESC" if order == "desc" else "ASC"
        rows = connection.execute(
            f"""
            SELECT t.id, t.reference, t.depot_id, t.state, t.planned_start, t.planned_end,
                   t.dispatched_at, t.actual_start, t.completed_at, t.actual_distance_km,
                   t.revision, t.created_at, t.updated_at,
                   CASE WHEN r.id IS NOT NULL THEN jsonb_build_object(
                       'id',r.id, 'vehicle_id',r.vehicle_id, 'driver_id',r.driver_id, 'state',r.state
                   ) END AS reservation
            FROM trips t
            LEFT JOIN LATERAL (
                SELECT r.id, r.vehicle_id, r.driver_id, r.state FROM reservations r
                WHERE r.organization_id = t.organization_id AND r.trip_id = t.id
                    AND r.state IN ('RESERVED','ON_TRIP')
                LIMIT 1
            ) r ON true
            WHERE t.organization_id = %(org)s
              AND (%(q)s::text IS NULL OR strpos(lower(t.reference), lower(%(q)s)) > 0)
              AND (%(states)s::text[] IS NULL OR t.state = ANY(%(states)s))
              AND (%(lower)s::timestamptz IS NULL OR t.planned_start >= %(lower)s)
              AND (%(upper)s::timestamptz IS NULL OR t.planned_start < %(upper)s)
              AND ((%(vehicle)s::uuid IS NULL AND %(driver)s::uuid IS NULL) OR EXISTS (
                   SELECT 1 FROM reservations rr
                   WHERE rr.organization_id = t.organization_id AND rr.trip_id = t.id
                     AND (%(vehicle)s::uuid IS NULL OR rr.vehicle_id = %(vehicle)s)
                     AND (%(driver)s::uuid IS NULL OR rr.driver_id = %(driver)s)
              ))
              AND (%(timestamp)s::timestamptz IS NULL OR (t.created_at,t.id) {modifier} (%(timestamp)s,%(last_id)s))
            ORDER BY t.created_at {direction}, t.id {direction}
            LIMIT %(limit)s
            """,
            {**bounds, "org": org, "q": q, "states": state, "vehicle": vehicle_id, "driver": driver_id,
             "timestamp": timestamp, "last_id": last_id, "limit": limit + 1},
        ).fetchall()
    return Page[Trip](items=rows[:limit], next_cursor=encode_cursor(rows[limit - 1], sort, context)
                      if len(rows) > limit else None)


@router.get("/alerts", response_model=Page[Alert])
def list_alerts(
    request: Request,
    state: Annotated[list[AlertState] | None, Query()] = None,
    severity: Severity | None = None,
    alert_type: Annotated[str | None, Query(min_length=1, max_length=100)] = None,
    sort: Literal["opened_at"] = "opened_at",
    order: Literal["asc", "desc"] = "desc",
    limit: Annotated[int, Query(ge=1, le=100)] = 25,
    cursor: Annotated[str | None, Query(max_length=512)] = None,
):
    with operations_read(request) as (connection, session, _):
        org = session["organization_id"]
        context = [org, session["membership_id"], "alerts", sorted(set(state or [])), severity, alert_type, sort, order]
        timestamp, last_id = decode_cursor(cursor, context)
        modifier = "<" if order == "desc" else ">"
        direction = "DESC" if order == "desc" else "ASC"
        rows = connection.execute(
            f"""
            SELECT a.id, a.alert_type, a.subject_type, a.subject_id, a.severity, a.state, a.opened_at,
                   a.acknowledged_at, a.resolved_at, a.revision
            FROM alerts a
            WHERE a.organization_id = %(org)s AND ({ATTENTION_SUBJECTS})
              AND (%(states)s::text[] IS NULL OR a.state = ANY(%(states)s))
              AND (%(severity)s::text IS NULL OR a.severity = %(severity)s)
              AND (%(alert_type)s::text IS NULL OR a.alert_type = %(alert_type)s)
              AND (%(timestamp)s::timestamptz IS NULL OR (a.opened_at,a.id) {modifier} (%(timestamp)s,%(last_id)s))
            ORDER BY a.opened_at {direction}, a.id {direction}
            LIMIT %(limit)s
            """,
            {"org": org, "states": state, "severity": severity, "alert_type": alert_type,
             "timestamp": timestamp, "last_id": last_id, "limit": limit + 1},
        ).fetchall()
    return Page[Alert](items=rows[:limit], next_cursor=encode_cursor(rows[limit - 1], sort, context)
                       if len(rows) > limit else None)
