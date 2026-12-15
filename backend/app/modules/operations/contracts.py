from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

TripState = Literal["DRAFT", "PLANNED", "DISPATCHED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]
AlertState = Literal["OPEN", "ACKNOWLEDGED", "RESOLVED"]
Severity = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]


class Metric(BaseModel):
    id: str
    value: Decimal | None
    unit: str
    numerator: Decimal | None = None
    denominator: Decimal | None = None
    unavailable_reason: Literal["MISSING_DISTANCE", "MISSING_FUEL", "NO_DENOMINATOR"] | None = None


class Period(BaseModel):
    start: date = Field(serialization_alias="from")
    end: date = Field(serialization_alias="to")
    timezone: str


class TrendDay(BaseModel):
    date: date
    shipments_created: int | None
    utilization_pct: Decimal | None


class TripCost(BaseModel):
    trip_id: UUID
    amount: Decimal
    currency: str = "INR"


class Maintenance(BaseModel):
    due: int
    overdue: int


class OperationsReport(BaseModel):
    period: Period
    as_of: datetime
    definition_version: int = 1
    metrics: list[Metric]
    shipment_counts: dict[str, int]
    fleet_composition: dict[str, int]
    trip_costs: list[TripCost]
    unlinked_cost_amount: Decimal | None
    maintenance: Maintenance
    daily_trend: list[TrendDay]


class Reservation(BaseModel):
    id: UUID
    vehicle_id: UUID
    driver_id: UUID
    state: Literal["RESERVED", "ON_TRIP", "RELEASED"]


class Trip(BaseModel):
    id: UUID
    reference: str
    depot_id: UUID
    state: TripState
    planned_start: datetime
    planned_end: datetime
    dispatched_at: datetime | None
    actual_start: datetime | None
    completed_at: datetime | None
    actual_distance_km: Decimal | None
    reservation: Reservation | None
    revision: int
    created_at: datetime
    updated_at: datetime


class Alert(BaseModel):
    id: UUID
    alert_type: str
    subject_type: str
    subject_id: UUID
    severity: Severity
    state: AlertState
    opened_at: datetime
    acknowledged_at: datetime | None
    resolved_at: datetime | None
    revision: int


class Page[Item](BaseModel):
    items: list[Item]
    next_cursor: str | None
