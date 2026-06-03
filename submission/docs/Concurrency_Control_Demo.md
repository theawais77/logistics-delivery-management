# Concurrency Control Demo

## Concept

Concurrency control handles multiple users trying to access or update the same data at the same time.

## Where Used

Function:

```sql
assign_driver_with_lock(...)
```

The function uses:

```sql
SELECT status
FROM shipments
WHERE id = p_shipment_id
FOR UPDATE;
```

## Why Used

In a logistics office, two staff users may try to assign the same shipment to different drivers.

## How It Helps

`SELECT ... FOR UPDATE` locks the shipment row. The first transaction gets the lock. The second transaction waits. After the first commits, the second sees that the shipment is already assigned and fails safely.

## Demo Steps

Tab A:

```sql
BEGIN;
SELECT id, status FROM shipments WHERE id = 1 FOR UPDATE;
```

Keep Tab A open.

Tab B:

```sql
BEGIN;
SELECT id, status FROM shipments WHERE id = 1 FOR UPDATE;
```

Tab B waits because Tab A owns the row lock.

Tab A:

```sql
UPDATE shipments SET status = 'assigned' WHERE id = 1;
COMMIT;
```

Tab B then continues. If it tries assignment logic, it should reject the shipment because it is no longer assignable.

