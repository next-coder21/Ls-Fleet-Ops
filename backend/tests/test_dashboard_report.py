import unittest
from datetime import date
from decimal import Decimal
from uuid import uuid4

from app.api.routes.auth import AuthError
from app.modules.auth.database import database
from app.modules.operations.cursors import decode_cursor, encode_cursor
from app.modules.operations.reports import report


class DashboardReportTest(unittest.TestCase):
    def test_metrics_and_tenant_isolation(self):
        day = date(2024, 6, 1)
        with database() as connection, connection.transaction(force_rollback=True):
            def insert(query, values=()):
                return connection.execute(query + " RETURNING id", values).fetchone()["id"]

            def create_scope():
                org = insert(
                    "INSERT INTO organizations (slug,name,timezone,units) VALUES (%s,'Test','Asia/Kolkata','metric')",
                    (str(uuid4()),),
                )
                depot = insert(
                    "INSERT INTO depots (organization_id,code,name,address) VALUES (%s,'D1','Test depot','Test')",
                    (org,),
                )
                vehicle = insert("""
                    INSERT INTO vehicles (organization_id,registration,registration_norm,type,
                                          capacity_kg,odometer_km,depot_id,created_at)
                    VALUES (%s,'TEST1','TEST1','TRUCK',5000,900,%s,'2024-06-01 16:00+05:30')
                    """, (org, depot))
                return org, depot, vehicle

            org, depot, vehicle = create_scope()
            foreign_org, _, foreign_vehicle = create_scope()
            driver = insert("""
                INSERT INTO drivers (organization_id,full_name,license_number,license_norm,license_expiry)
                VALUES (%s,'Test driver','TEST','TEST','2027-01-01')
                """, (org,))
            for reference, start_hour, distance in (("T1", 17, 100), ("T2", 18, None)):
                start = f"2024-06-01 {start_hour}:00+05:30"
                trip = insert("""
                    INSERT INTO trips (organization_id,depot_id,reference,state,planned_start,planned_end,
                                       actual_start,completed_at,actual_distance_km)
                    VALUES (%s,%s,%s,'COMPLETED',%s,'2024-06-01 19:00+05:30',%s,'2024-06-01 19:00+05:30',%s)
                    """, (org, depot, reference, start, start, distance))
                insert("""
                    INSERT INTO reservations (organization_id,trip_id,vehicle_id,driver_id,planned_interval,state)
                    VALUES (%s,%s,%s,%s,tstzrange(%s,'2024-06-01 19:00+05:30','[)'),'RELEASED')
                    """, (org, trip, vehicle, driver, start))
                if reference == "T1":
                    connection.execute("""
                        INSERT INTO expenses (organization_id,vehicle_id,trip_id,expense_type,expense_date,amount,liters,state)
                        VALUES (%s,%s,%s,'FUEL',%s,500,10,'ACTIVE'),
                               (%s,%s,%s,'TOLL',%s,250,NULL,'ACTIVE'),
                               (%s,%s,%s,'TOLL',%s,100,NULL,'VOID')
                        """, (org, vehicle, trip, day) * 3)
            customer = insert("INSERT INTO customers (organization_id,code,name) VALUES (%s,'C1','Test customer')", (org,))
            for ref, delivered_at in (("S1", "2024-06-01 21:00+05:30"), ("S2", "2024-06-01 23:55+05:30"),
                                      ("S3", "2024-06-02 00:00+05:30")):
                insert("""
                    INSERT INTO shipments (organization_id,customer_id,reference,reference_norm,origin_snapshot,
                        destination_snapshot,weight_kg,pickup_start,pickup_end,delivery_start,delivery_end,
                        priority,state,delivered_at,created_at)
                    VALUES (%s,%s,%s,%s,'{}','{}',500,'2024-06-01 16:00+05:30',
                        '2024-06-01 18:00+05:30','2024-06-01 20:00+05:30','2024-06-01 22:00+05:30',
                        'NORMAL','DELIVERED',%s,'2024-06-01 00:00+05:30')
                    """, (org, customer, ref, ref, delivered_at))

            session = {"organization_id": org, "timezone": "Asia/Kolkata"}
            result = report(connection, session, {"ADMIN"}, day, day, None, None)
            metrics = {item.id: item.value for item in result.metrics}
            self.assertEqual(metrics["on_time_delivery_pct"], Decimal("50.00"))
            self.assertEqual(metrics["fleet_utilization_pct"], Decimal("25.00"))
            self.assertEqual(metrics["fuel_efficiency"], Decimal("10.00"))
            self.assertEqual(metrics["delivered_shipments"], 2)
            self.assertEqual(result.shipment_counts, {"DELIVERED": 3})
            self.assertEqual(result.fleet_composition, {"TRUCK": 1})
            self.assertEqual(result.trip_costs[0].amount, Decimal(750))

            limited = report(connection, session, {"VIEWER"}, day, day, None, None)
            self.assertEqual(limited.trip_costs, [])
            self.assertIsNone(limited.unlinked_cost_amount)
            foreign = report(connection, {**session, "organization_id": foreign_org}, {"ADMIN"}, day, day, None, None)
            self.assertIsNone(next(m.value for m in foreign.metrics if m.id == "on_time_delivery_pct"))
            with self.assertRaises(AuthError) as error:
                report(connection, session, {"ADMIN"}, day, day, None, foreign_vehicle)
            self.assertEqual(error.exception.status, 404)

    def test_cursor_rejects_changed_filters(self):
        from datetime import datetime, timezone

        row = {"id": uuid4(), "created_at": datetime.now(timezone.utc)}
        context = [uuid4(), "trips", "COMPLETED"]
        cursor = encode_cursor(row, "created_at", context)
        self.assertEqual(decode_cursor(cursor, context), (row["created_at"], row["id"]))
        with self.assertRaises(AuthError):
            decode_cursor(cursor, [context[0], "trips", "IN_PROGRESS"])


if __name__ == "__main__":
    unittest.main()
