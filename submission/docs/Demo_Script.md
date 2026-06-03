# Demo Script

## 1. Show Project Database

Open Neon PostgreSQL and show tables.

Explain:
The project is database-focused. Frontend is only a support layer.

## 2. Show ER Diagram

Open `ER_Diagram.md`.

Explain:
The schema is normalized. Shipments are linked to hubs, payments, tracking events, and assignments.

## 3. Show SQL Scripts

Open `submission/sql`.

Explain:
Scripts are separated by concept: schema, constraints, triggers, procedures, indexes, views, partitioning, seed, and demo queries.

## 4. Demonstrate Stored Function

Run:

```sql
SELECT * FROM create_logistics_shipment(...);
```

Explain:
This creates shipment, payment, and tracking event together.

## 5. Demonstrate ACID

Run a successful transaction, then a forced failure with negative payment amount.

Explain:
The failed transaction rolls back and does not leave partial data.

## 6. Demonstrate Concurrency

Open two SQL tabs.

Run `SELECT ... FOR UPDATE` on the same shipment.

Explain:
The second transaction waits because the row is locked.

## 7. Demonstrate Indexing

Run `EXPLAIN ANALYZE` before and after index creation.

Explain:
Indexes reduce scan cost and execution time.

## 8. Demonstrate GIN and BRIN

Show:

- GIN index for full-text shipment search
- BRIN index for time-series driver locations

Explain:
Different index types are selected according to query pattern.

## 9. Demonstrate Views

Run:

```sql
SELECT * FROM vw_active_shipments;
SELECT * FROM vw_driver_performance;
```

Explain:
Views simplify complex report queries.

## 10. Demonstrate Materialized View

Run:

```sql
REFRESH MATERIALIZED VIEW mv_hub_workload_summary;
SELECT * FROM mv_hub_workload_summary;
```

Explain:
Materialized views store precomputed reports for faster access.

## 11. Demonstrate Partitioning

Run the partition query from `07_partitioning.sql`.

Explain:
Partitioning helps large time-series tables by scanning only relevant partitions.

