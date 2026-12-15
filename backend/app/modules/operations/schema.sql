-- Dashboard data sources. Tables and tenant keys follow the FleetOps ERD.
CREATE TABLE IF NOT EXISTS depots (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id),
    code text NOT NULL,
    name text NOT NULL,
    address text NOT NULL,
    active boolean NOT NULL DEFAULT true,
    archived_at timestamptz,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, id),
    UNIQUE (organization_id, code)
);

CREATE TABLE IF NOT EXISTS vehicles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id),
    registration text NOT NULL,
    registration_norm text NOT NULL,
    type text NOT NULL,
    capacity_kg numeric(12,3) NOT NULL CHECK (capacity_kg > 0),
    odometer_km numeric(12,3) NOT NULL CHECK (odometer_km >= 0),
    depot_id uuid NOT NULL,
    active boolean NOT NULL DEFAULT true,
    archived_at timestamptz,
    maintenance_locked boolean NOT NULL DEFAULT false,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, id),
    UNIQUE (organization_id, registration_norm),
    FOREIGN KEY (organization_id, depot_id) REFERENCES depots(organization_id, id)
);

CREATE TABLE IF NOT EXISTS drivers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id),
    membership_id uuid,
    full_name text NOT NULL,
    license_number text NOT NULL,
    license_norm text NOT NULL,
    license_expiry date NOT NULL,
    active boolean NOT NULL DEFAULT true,
    archived_at timestamptz,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, id),
    UNIQUE (organization_id, license_norm),
    UNIQUE (organization_id, membership_id),
    FOREIGN KEY (organization_id, membership_id) REFERENCES memberships(organization_id, id)
);

CREATE TABLE IF NOT EXISTS customers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id),
    code text NOT NULL,
    name text NOT NULL,
    contact_name text,
    phone text,
    email text,
    active boolean NOT NULL DEFAULT true,
    archived_at timestamptz,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, id),
    UNIQUE (organization_id, code)
);

CREATE TABLE IF NOT EXISTS shipments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id),
    customer_id uuid NOT NULL,
    reference text NOT NULL,
    reference_norm text NOT NULL,
    origin_snapshot jsonb NOT NULL,
    destination_snapshot jsonb NOT NULL,
    weight_kg numeric(12,3) NOT NULL CHECK (weight_kg > 0),
    pickup_start timestamptz NOT NULL,
    pickup_end timestamptz NOT NULL,
    delivery_start timestamptz NOT NULL,
    delivery_end timestamptz NOT NULL,
    priority text NOT NULL,
    state text NOT NULL CHECK (state IN ('DRAFT','READY','ASSIGNED','IN_TRANSIT','DELIVERED','EXCEPTION','CANCELLED')),
    cancelled_reason text,
    delivered_at timestamptz,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, id),
    UNIQUE (organization_id, reference_norm),
    FOREIGN KEY (organization_id, customer_id) REFERENCES customers(organization_id, id),
    CHECK (pickup_start <= pickup_end AND delivery_start <= delivery_end AND pickup_start <= delivery_end)
);

CREATE TABLE IF NOT EXISTS trips (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id),
    reference text NOT NULL,
    depot_id uuid NOT NULL,
    planned_start timestamptz NOT NULL,
    planned_end timestamptz NOT NULL,
    state text NOT NULL CHECK (state IN ('DRAFT','PLANNED','DISPATCHED','IN_PROGRESS','COMPLETED','CANCELLED')),
    actual_start timestamptz,
    completed_at timestamptz,
    dispatched_at timestamptz,
    cancel_reason text,
    actual_distance_km numeric(12,3) CHECK (actual_distance_km >= 0),
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, id),
    UNIQUE (organization_id, reference),
    FOREIGN KEY (organization_id, depot_id) REFERENCES depots(organization_id, id),
    CHECK (planned_start < planned_end),
    CHECK (completed_at IS NULL OR (actual_start IS NOT NULL AND completed_at >= actual_start))
);

CREATE TABLE IF NOT EXISTS reservations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id),
    trip_id uuid NOT NULL,
    vehicle_id uuid NOT NULL,
    driver_id uuid NOT NULL,
    planned_interval tstzrange NOT NULL CHECK (
        NOT isempty(planned_interval) AND NOT lower_inf(planned_interval)
        AND NOT upper_inf(planned_interval) AND lower_inc(planned_interval)
        AND NOT upper_inc(planned_interval)
    ),
    state text NOT NULL CHECK (state IN ('RESERVED','ON_TRIP','RELEASED')),
    released_at timestamptz,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, id),
    FOREIGN KEY (organization_id, trip_id) REFERENCES trips(organization_id, id),
    FOREIGN KEY (organization_id, vehicle_id) REFERENCES vehicles(organization_id, id),
    FOREIGN KEY (organization_id, driver_id) REFERENCES drivers(organization_id, id)
);

CREATE UNIQUE INDEX IF NOT EXISTS reservations_current_trip ON reservations (organization_id, trip_id)
    WHERE state IN ('RESERVED','ON_TRIP');

CREATE TABLE IF NOT EXISTS trip_shipments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id),
    trip_id uuid NOT NULL,
    shipment_id uuid NOT NULL,
    state text NOT NULL CHECK (state IN ('PROPOSED','ACTIVE','RELEASED')),
    assigned_at timestamptz,
    released_at timestamptz,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, id),
    UNIQUE (organization_id, trip_id, shipment_id),
    FOREIGN KEY (organization_id, trip_id) REFERENCES trips(organization_id, id),
    FOREIGN KEY (organization_id, shipment_id) REFERENCES shipments(organization_id, id)
);

CREATE UNIQUE INDEX IF NOT EXISTS trip_shipments_active ON trip_shipments (organization_id, shipment_id)
    WHERE state = 'ACTIVE';

CREATE TABLE IF NOT EXISTS expenses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id),
    vehicle_id uuid NOT NULL,
    trip_id uuid,
    expense_type text NOT NULL CHECK (expense_type IN ('FUEL','TOLL','MAINTENANCE','OTHER')),
    expense_date date NOT NULL,
    amount numeric(14,2) NOT NULL CHECK (amount >= 0),
    currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
    liters numeric(12,3) CHECK (liters > 0),
    odometer_km numeric(12,3) CHECK (odometer_km >= 0),
    state text NOT NULL DEFAULT 'ACTIVE' CHECK (state IN ('ACTIVE','VOID')),
    notes text,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, id),
    FOREIGN KEY (organization_id, vehicle_id) REFERENCES vehicles(organization_id, id),
    FOREIGN KEY (organization_id, trip_id) REFERENCES trips(organization_id, id)
);

CREATE TABLE IF NOT EXISTS maintenance_schedules (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id),
    vehicle_id uuid NOT NULL,
    service_type text NOT NULL,
    due_date date,
    due_odometer_km numeric(12,3) CHECK (due_odometer_km >= 0),
    interval_days integer CHECK (interval_days > 0),
    interval_km numeric(12,3) CHECK (interval_km > 0),
    active boolean NOT NULL DEFAULT true,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, id),
    FOREIGN KEY (organization_id, vehicle_id) REFERENCES vehicles(organization_id, id),
    CHECK (due_date IS NOT NULL OR due_odometer_km IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS maintenance_active_schedule ON maintenance_schedules
    (organization_id, vehicle_id, service_type) WHERE active;

CREATE TABLE IF NOT EXISTS alerts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id),
    alert_type text NOT NULL,
    subject_type text NOT NULL,
    subject_id uuid NOT NULL,
    rule_key text NOT NULL,
    severity text NOT NULL CHECK (severity IN ('LOW','MEDIUM','HIGH','CRITICAL')),
    state text NOT NULL CHECK (state IN ('OPEN','ACKNOWLEDGED','RESOLVED')),
    opened_at timestamptz NOT NULL,
    acknowledged_at timestamptz,
    acknowledged_by uuid,
    resolved_at timestamptz,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, id),
    FOREIGN KEY (organization_id, acknowledged_by) REFERENCES memberships(organization_id, id)
);

CREATE UNIQUE INDEX IF NOT EXISTS alerts_current_rule ON alerts
    (organization_id, alert_type, subject_type, subject_id, rule_key) WHERE resolved_at IS NULL;
CREATE INDEX IF NOT EXISTS ops_shipments_created ON shipments (organization_id, created_at);
CREATE INDEX IF NOT EXISTS ops_shipments_delivered ON shipments (organization_id, delivered_at) WHERE delivered_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS ops_trips_recent ON trips (organization_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS ops_reservations_trip ON reservations (organization_id, trip_id, vehicle_id);
CREATE INDEX IF NOT EXISTS ops_trip_shipments_history ON trip_shipments (organization_id, shipment_id, trip_id);
CREATE INDEX IF NOT EXISTS ops_expenses_date ON expenses (organization_id, expense_date);
CREATE INDEX IF NOT EXISTS ops_alerts_recent ON alerts (organization_id, opened_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS incidents (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id),
    trip_id uuid,
    shipment_id uuid,
    vehicle_id uuid,
    category text NOT NULL,
    severity text NOT NULL CHECK (severity IN ('LOW','MEDIUM','HIGH','CRITICAL')),
    reason text NOT NULL,
    state text NOT NULL CHECK (state IN ('OPEN','RESOLVED')),
    opened_by uuid,
    assigned_to uuid,
    occurred_at timestamptz NOT NULL,
    resolved_at timestamptz,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, id),
    FOREIGN KEY (organization_id, trip_id) REFERENCES trips(organization_id, id),
    FOREIGN KEY (organization_id, shipment_id) REFERENCES shipments(organization_id, id),
    FOREIGN KEY (organization_id, vehicle_id) REFERENCES vehicles(organization_id, id),
    FOREIGN KEY (organization_id, opened_by) REFERENCES memberships(organization_id, id),
    FOREIGN KEY (organization_id, assigned_to) REFERENCES memberships(organization_id, id),
    CHECK (num_nonnulls(trip_id, shipment_id, vehicle_id) > 0)
);

CREATE INDEX IF NOT EXISTS ops_open_incidents ON incidents (organization_id, occurred_at DESC) WHERE state = 'OPEN';
