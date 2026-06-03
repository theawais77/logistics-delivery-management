# Normalization

## 1NF

All tables store atomic values. Tracking history is not stored as repeated columns inside `shipments`; it is separated into `shipment_events`.

Why helpful:

- A shipment can have unlimited tracking events.
- We avoid columns like `event1`, `event2`, `event3`.

## 2NF

Tables use single-column surrogate primary keys, and non-key attributes depend on the full primary key.

Why helpful:

- Driver phone and license data belongs to `drivers`, not `shipments`.
- Hub city/address belongs to `hubs`, not repeated inside every shipment.

## 3NF

Non-key attributes do not depend on other non-key attributes.

Examples:

- `destination_hub_id` stores a reference; hub city is read through `hubs`.
- Payment status is stored in `payments`, not duplicated in `shipments`.
- Driver user data is separated from operational driver data.

Why helpful:

- Reduces update anomalies.
- Keeps reports consistent.
- Makes foreign key relationships clear for ERD and viva.

