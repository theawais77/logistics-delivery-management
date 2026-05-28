# Demo Script

1. Open Neon and show the PostgreSQL database.
2. Show the tables from `src/sql/schema.sql`.
3. Explain relationships: shipments, events, payments, assignments, drivers, vehicles, hubs.
4. Run the app and open `/db-test` to show `SELECT version()`.
5. Login with seeded staff/admin account.
6. Open dashboard and explain aggregate SQL counts.
7. Create a shipment and explain the atomic transaction.
8. Open shipment detail and show tracking history.
9. Update shipment status and show the inserted tracking event.
10. Assign a driver and explain `SELECT ... FOR UPDATE`.
11. Show `src/sql/concurrency_demo.sql` for the two-tab concurrency demo.
12. Open reports and show aggregation queries.
13. Run `EXPLAIN ANALYZE` before indexes if demonstrating from a clean DB.
14. Run `npm.cmd run db:indexes`.
15. Run `EXPLAIN ANALYZE` again and compare the query plan.
16. Explain ACID properties using the examples from the report.
