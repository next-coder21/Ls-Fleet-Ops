WITH
scoped_vehicles AS (
    SELECT *
    FROM vehicles
    WHERE organization_id = %(org)s
      AND (%(depot)s::uuid IS NULL OR depot_id = %(depot)s)
      AND (%(vehicle)s::uuid IS NULL OR id = %(vehicle)s)
),
scoped_trips AS (
    SELECT t.*
    FROM trips t
    WHERE t.organization_id = %(org)s
      AND (%(depot)s::uuid IS NULL OR t.depot_id = %(depot)s)
      AND (%(vehicle)s::uuid IS NULL OR EXISTS (
          SELECT 1 FROM reservations r
          WHERE r.organization_id = t.organization_id AND r.trip_id = t.id AND r.vehicle_id = %(vehicle)s
      ))
),
scoped_shipments AS (
    SELECT s.* FROM shipments s
    WHERE s.organization_id = %(org)s
      AND ((%(depot)s::uuid IS NULL AND %(vehicle)s::uuid IS NULL) OR EXISTS (
          SELECT 1 FROM trip_shipments l JOIN scoped_trips t ON t.id = l.trip_id
          WHERE l.organization_id = s.organization_id AND l.shipment_id = s.id AND l.state <> 'PROPOSED'
      ))
),
created AS (
    SELECT state, (created_at AT TIME ZONE %(tz)s)::date AS day
    FROM scoped_shipments WHERE created_at >= %(lower)s AND created_at < %(upper)s
),
delivered AS (
    SELECT count(*) AS total, count(*) FILTER (WHERE delivery_end IS NOT NULL) AS committed,
           count(*) FILTER (WHERE delivered_at <= delivery_end) AS on_time
    FROM scoped_shipments
    WHERE state = 'DELIVERED' AND delivered_at >= %(lower)s AND delivered_at < %(upper)s
),
active_vehicles AS (
    SELECT id, tstzrange(
        greatest(created_at, %(lower)s),
        least(coalesce(archived_at, %(upper)s), %(upper)s), '[)'
    ) AS available
    FROM scoped_vehicles
    WHERE (active OR archived_at IS NOT NULL)
      AND greatest(created_at, %(lower)s) < least(coalesce(archived_at, %(upper)s), %(upper)s)
),
actual_allocations AS (
    SELECT t.actual_start, least(coalesce(t.completed_at, %(as_of)s), %(upper)s) AS actual_end,
           r.vehicle_id
    FROM scoped_trips t
    JOIN LATERAL (
        SELECT vehicle_id FROM reservations r
        WHERE r.organization_id = t.organization_id AND r.trip_id = t.id
          AND r.state IN ('ON_TRIP','RELEASED')
        ORDER BY (r.state = 'ON_TRIP') DESC, r.created_at DESC, r.id DESC
        LIMIT 1
    ) r ON true
    WHERE t.state IN ('IN_PROGRESS','COMPLETED') AND t.actual_start IS NOT NULL
      AND (t.state <> 'COMPLETED' OR t.completed_at IS NOT NULL)
      AND t.actual_start < least(coalesce(t.completed_at, %(as_of)s), %(upper)s)
),
occupied AS (
    SELECT v.id, range_agg(v.available * tstzrange(t.actual_start, t.actual_end, '[)')) AS ranges
    FROM active_vehicles v JOIN actual_allocations t ON t.vehicle_id = v.id
    GROUP BY v.id
),
days AS (
    SELECT (%(start)s::date + day_offset) AS day,
           tstzrange(
               (%(start)s::date + day_offset)::timestamp AT TIME ZONE %(tz)s,
               (%(start)s::date + day_offset + 1)::timestamp AT TIME ZONE %(tz)s, '[)'
           ) AS day_span
    FROM generate_series(0, %(end)s::date - %(start)s::date) AS days(day_offset)
),
daily_available AS (
    SELECT d.day, sum(extract(epoch FROM upper(r.overlap) - lower(r.overlap))) AS seconds
    FROM days d JOIN active_vehicles v ON d.day_span && v.available
    CROSS JOIN LATERAL (SELECT d.day_span * v.available AS overlap) r
    GROUP BY d.day
),
daily_occupied AS (
    SELECT d.day, sum(extract(epoch FROM upper(r.overlap) - lower(r.overlap))) AS seconds
    FROM days d JOIN occupied o ON multirange(d.day_span) && o.ranges
    CROSS JOIN LATERAL unnest(multirange(d.day_span) * o.ranges) r(overlap)
    GROUP BY d.day
),
daily_counts AS (
    SELECT day, count(*) AS count FROM created GROUP BY day
),
trend AS (
    SELECT d.day, coalesce(c.count, 0) AS shipments_created,
           coalesce(av.seconds, 0) AS available, coalesce(oc.seconds, 0) AS occupied
    FROM days d LEFT JOIN daily_counts c USING (day)
    LEFT JOIN daily_available av USING (day) LEFT JOIN daily_occupied oc USING (day)
),
due_schedules AS (
    SELECT (ms.due_date < %(today)s OR ms.due_odometer_km < v.odometer_km) AS overdue
    FROM maintenance_schedules ms JOIN scoped_vehicles v ON v.id = ms.vehicle_id
    WHERE ms.organization_id = %(org)s AND ms.active AND v.active AND v.archived_at IS NULL
      AND (ms.due_date <= %(today)s OR ms.due_odometer_km <= v.odometer_km)
),
fuel AS (
    SELECT t.id, t.actual_distance_km AS distance, sum(e.liters) AS liters
    FROM scoped_trips t JOIN expenses e ON e.trip_id = t.id AND e.organization_id = t.organization_id
    WHERE t.state = 'COMPLETED' AND t.completed_at >= %(lower)s AND t.completed_at < %(upper)s
      AND e.expense_type = 'FUEL' AND e.state = 'ACTIVE' AND e.liters > 0
      AND e.expense_date BETWEEN %(start)s AND %(end)s
      AND (%(vehicle)s::uuid IS NULL OR e.vehicle_id = %(vehicle)s)
      AND EXISTS (SELECT 1 FROM reservations r WHERE r.organization_id = t.organization_id
                  AND r.trip_id = t.id AND r.vehicle_id = e.vehicle_id AND r.state = 'RELEASED')
    GROUP BY t.id, t.actual_distance_km
)
SELECT
    (SELECT count(*) FROM scoped_vehicles WHERE active AND archived_at IS NULL) AS active_vehicles,
    (SELECT count(*) FROM scoped_vehicles WHERE archived_at IS NULL) AS registered_vehicles,
    (SELECT coalesce(jsonb_object_agg(type, count), '{}'::jsonb)
        FROM (SELECT type, count(*) FROM scoped_vehicles WHERE archived_at IS NULL GROUP BY type) vc)
        AS fleet_composition,
    (SELECT count(*) FROM scoped_trips WHERE state IN ('DISPATCHED','IN_PROGRESS')) AS active_trips,
    (SELECT count(*) FROM scoped_shipments WHERE state = 'READY') AS ready_shipments,
    (SELECT count(*) FROM incidents i WHERE i.organization_id = %(org)s AND i.state = 'OPEN'
        AND ((%(depot)s::uuid IS NULL AND %(vehicle)s::uuid IS NULL)
            OR i.trip_id IN (SELECT id FROM scoped_trips)
            OR i.shipment_id IN (SELECT id FROM scoped_shipments)
            OR i.vehicle_id IN (SELECT id FROM scoped_vehicles))) AS open_exceptions,
    (SELECT coalesce(jsonb_object_agg(state, count), '{}'::jsonb)
        FROM (SELECT state, count(*) FROM created GROUP BY state) sc) AS shipment_counts,
    (SELECT total FROM delivered) AS delivered,
    (SELECT committed FROM delivered) AS committed,
    (SELECT on_time FROM delivered) AS on_time,
    (SELECT count(*) FROM due_schedules WHERE overdue IS NOT TRUE) AS due,
    (SELECT count(*) FROM due_schedules WHERE overdue IS TRUE) AS overdue,
    (SELECT sum(available) FROM trend) AS available,
    (SELECT sum(occupied) FROM trend) AS occupied,
    (SELECT sum(distance) FILTER (WHERE distance IS NOT NULL) FROM fuel) AS fuel_distance,
    (SELECT sum(liters) FILTER (WHERE distance IS NOT NULL) FROM fuel) AS fuel_liters,
    (SELECT count(*) FROM fuel) AS fuel_trips,
    (SELECT jsonb_agg(jsonb_build_object('date', day, 'shipments_created', shipments_created,
                'utilization_pct', round(occupied * 100 / nullif(available, 0), 2)::text)
                ORDER BY day) FROM trend) AS daily_trend
