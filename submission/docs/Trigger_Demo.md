# Trigger Demo

## Concept

Triggers automatically execute database logic when rows change.

## Where Used

`03_triggers.sql`

Triggers:

- `trg_*_updated_at`
- `trg_shipments_validate_status`
- `trg_shipments_audit_status`

## Why Used

The database should protect important rules even if the app code has a bug.

## How It Helps

- `updated_at` is maintained automatically.
- Invalid status transitions are rejected.
- Every shipment status change is recorded in `audit_logs`.

## Demo

```sql
UPDATE shipments
SET status = 'delayed'
WHERE id = 1;

SELECT *
FROM audit_logs
ORDER BY changed_at DESC
LIMIT 5;
```

