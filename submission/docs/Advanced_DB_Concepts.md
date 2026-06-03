# Advanced Database Concepts

## Stored Functions / Procedures

What:
Stored functions are PostgreSQL routines written in PL/pgSQL.

Where used:
`04_functions_procedures.sql`

Why used:
Shipment creation, status update, and driver assignment are important business operations. Moving them into PostgreSQL shows database-side programming and makes the logic reusable.

How it helps:
The same operation can be called from the app or SQL console, and PostgreSQL enforces the operation consistently.

Demo:
Run `SELECT * FROM create_logistics_shipment(...);`

## Transactions / ACID

What:
A transaction groups multiple SQL operations so they commit or rollback together.

Where used:
`create_logistics_shipment`, `update_shipment_status_db`, and app APIs.

Why used:
A shipment should not exist without its payment row and first tracking event.

How it helps:
Prevents half-created data and demonstrates atomicity, consistency, isolation, and durability.

Demo:
Run a valid shipment creation, then run an invalid payment insert inside a transaction and show rollback.

## Concurrency Control

What:
Concurrency control prevents conflicts when multiple users update the same data.

Where used:
`assign_driver_with_lock` uses `SELECT ... FOR UPDATE`.

Why used:
Two staff users should not assign the same shipment at the same time.

How it helps:
The first transaction locks the shipment row. The second transaction waits, then sees the updated status and fails safely.

Demo:
Open two SQL tabs and run the concurrency steps from `10_demo_queries.sql`.

## Indexing Strategy

What:
Indexes help PostgreSQL find rows faster.

Where used:
`05_indexes.sql`

Why used:
The system searches by tracking number, status, hub, payment status, event time, and text fields.

How it helps:
Reduces full table scans and improves report/search performance.

Demo:
Run `EXPLAIN ANALYZE` before and after creating indexes.

## GIN Full-Text Search

What:
GIN indexes support advanced text search.

Where used:
`idx_shipments_full_text_search`

Why used:
Users may search shipments by receiver, address, status, or tracking text.

How it helps:
It performs better than repeated `ILIKE '%text%'` searches on larger data.

Demo:
Run the full-text search query in `10_demo_queries.sql`.

## BRIN Index

What:
BRIN indexes summarize physical ranges of large ordered tables.

Where used:
`driver_locations(recorded_at)`

Why used:
Driver location records are time-series data.

How it helps:
For large GPS history tables, BRIN is small and efficient for date-range scans.

Demo:
Run date-range queries on `driver_locations`.

## Triggers

What:
Triggers automatically run database logic when rows are inserted or updated.

Where used:
`03_triggers.sql`

Why used:
The database should maintain `updated_at`, validate status transitions, and write audit logs.

How it helps:
Rules are enforced even if a frontend/backend bug occurs.

Demo:
Update a shipment status and then query `audit_logs`.

## Views

What:
Views are saved SQL queries.

Where used:
`vw_active_shipments`, `vw_driver_performance`, `vw_payment_summary`

Why used:
Reports need repeated joins and grouping.

How it helps:
Makes report SQL simpler and reusable.

Demo:
Run `SELECT * FROM vw_active_shipments;`

## Materialized Views

What:
Materialized views store precomputed query results.

Where used:
`mv_hub_workload_summary`

Why used:
Hub workload reports can be expensive as data grows.

How it helps:
Reports load faster because results are stored until refreshed.

Demo:
Run `REFRESH MATERIALIZED VIEW mv_hub_workload_summary;`

## Partitioning

What:
Partitioning splits one logical table into smaller physical tables.

Where used:
`driver_location_history_partitioned`

Why used:
GPS/location data grows quickly over time.

How it helps:
Date-range queries scan only relevant partitions.

Demo:
Run the partition query in `07_partitioning.sql` with `EXPLAIN ANALYZE`.

