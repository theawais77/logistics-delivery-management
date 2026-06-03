# ACID Demo

## Concept

ACID means:

- Atomicity: all steps succeed or all rollback
- Consistency: constraints keep data valid
- Isolation: concurrent transactions do not corrupt each other
- Durability: committed data remains saved

## Where Used

Stored function:

```sql
create_logistics_shipment(...)
```

This function inserts:

1. shipment row
2. payment row
3. first tracking event

## Why Used

A shipment without payment or tracking event is incomplete. These records must be created together.

## How It Helps

If payment insertion fails, PostgreSQL rolls back the shipment too. This prevents inconsistent logistics data.

## Demo Steps

Successful commit:

```sql
SELECT * FROM create_logistics_shipment(...);
```

Rollback example:

```sql
BEGIN;

INSERT INTO shipments(
  tracking_number, sender_name, sender_phone, receiver_name, receiver_phone,
  receiver_address, origin_hub_id, destination_hub_id, weight_kg, service_type,
  expected_delivery_date
)
VALUES (
  'LDM-ROLLBACK-DEMO', 'Sender', '+92', 'Receiver', '+92', 'Address',
  1, 2, 2.5, 'standard', CURRENT_DATE + 2
);

INSERT INTO payments(shipment_id, method, amount, status)
VALUES (currval('shipments_id_seq'), 'cod', -1, 'pending');

ROLLBACK;
```

The second insert fails because `amount >= 0` is enforced by a check constraint.

