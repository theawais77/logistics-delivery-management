# Query Optimization Report

## Goal

Show that PostgreSQL query plans improve when suitable indexes are added.

## Query 1: Recent In-Transit Shipments

```sql
EXPLAIN ANALYZE
SELECT id, tracking_number
FROM shipments
WHERE status = 'in_transit'
ORDER BY created_at DESC
LIMIT 50;
```

Index:

```sql
CREATE INDEX idx_shipments_status_created_at
ON shipments(status, created_at DESC);
```

Why used:
The query filters by `status` and sorts by `created_at`. A composite index matches both operations.

Helpful because:
PostgreSQL can avoid scanning and sorting many rows.

## Query 2: Hub Workload

```sql
EXPLAIN ANALYZE
SELECT id, tracking_number
FROM shipments
WHERE destination_hub_id = 2
  AND status IN ('created', 'assigned', 'in_transit', 'delayed');
```

Index:

```sql
CREATE INDEX idx_shipments_destination_status
ON shipments(destination_hub_id, status);
```

Why used:
Hub managers often need active shipments for a specific destination hub.

Helpful because:
The database can jump directly to rows for the selected hub and status group.

## Query 3: Tracking History

```sql
EXPLAIN ANALYZE
SELECT id, status, event_time
FROM shipment_events
WHERE shipment_id = 1
ORDER BY event_time DESC;
```

Index:

```sql
CREATE INDEX idx_shipment_events_shipment_time
ON shipment_events(shipment_id, event_time DESC);
```

Why used:
Customers frequently view tracking history for one shipment.

Helpful because:
The index supports both filtering by shipment and ordering by latest event first.

## Query 4: Full-Text Search

```sql
EXPLAIN ANALYZE
SELECT tracking_number, receiver_name, receiver_address
FROM shipments
WHERE to_tsvector('english', tracking_number || ' ' || receiver_name || ' ' || receiver_address)
@@ plainto_tsquery('english', 'Lahore express');
```

Index:

```sql
CREATE INDEX idx_shipments_full_text_search
ON shipments USING GIN (...);
```

Why used:
Search is more realistic than exact matching.

Helpful because:
GIN indexes are designed for text search and scale better than many `ILIKE` filters.

## Expected Evidence

In the `evidence/` folder, include:

- before-index plan
- after-index plan
- execution time comparison
- scan type comparison, for example sequential scan vs index scan

