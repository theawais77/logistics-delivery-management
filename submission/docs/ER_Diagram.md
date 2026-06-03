# ER Diagram

```mermaid
erDiagram
  USERS ||--o| DRIVERS : "driver profile"
  USERS ||--o{ SHIPMENTS : "creates"
  USERS ||--o{ DELIVERY_ASSIGNMENTS : "assigned by"

  HUBS ||--o{ DRIVERS : "home hub"
  HUBS ||--o{ VEHICLES : "current hub"
  HUBS ||--o{ SHIPMENTS : "origin hub"
  HUBS ||--o{ SHIPMENTS : "destination hub"

  SHIPMENTS ||--o{ SHIPMENT_EVENTS : "has tracking events"
  SHIPMENTS ||--o| PAYMENTS : "has payment"
  SHIPMENTS ||--o| DELIVERY_ASSIGNMENTS : "assigned once"
  SHIPMENTS ||--o{ DRIVER_LOCATIONS : "tracked during delivery"

  DRIVERS ||--o{ DELIVERY_ASSIGNMENTS : "assigned deliveries"
  DRIVERS ||--o{ DRIVER_LOCATIONS : "location history"

  VEHICLES ||--o{ DELIVERY_ASSIGNMENTS : "used for"

  USERS {
    bigint id PK
    text full_name
    text email UK
    text role
  }

  HUBS {
    bigint id PK
    text name UK
    text city
    numeric latitude
    numeric longitude
  }

  DRIVERS {
    bigint id PK
    bigint user_id FK
    text license_number UK
    bigint home_hub_id FK
  }

  VEHICLES {
    bigint id PK
    text registration_number UK
    text vehicle_type
    numeric capacity_kg
  }

  SHIPMENTS {
    bigint id PK
    text tracking_number UK
    bigint customer_id FK
    bigint origin_hub_id FK
    bigint destination_hub_id FK
    text status
  }

  SHIPMENT_EVENTS {
    bigint id PK
    bigint shipment_id FK
    text status
    text location
    timestamptz event_time
  }

  DELIVERY_ASSIGNMENTS {
    bigint id PK
    bigint shipment_id FK
    bigint driver_id FK
    bigint vehicle_id FK
  }

  PAYMENTS {
    bigint id PK
    bigint shipment_id FK
    text method
    numeric amount
    text status
  }

  DRIVER_LOCATIONS {
    bigint id PK
    bigint driver_id FK
    bigint shipment_id FK
    numeric latitude
    numeric longitude
    timestamptz recorded_at
  }
```

## Explanation

The ERD shows a normalized logistics database. `shipments` is the central table. It connects to hubs, tracking events, payment, and delivery assignment. Tracking events are separated so history can grow without changing the shipment row. Drivers are linked to users, and assignments connect shipments, drivers, and vehicles.

