# Relational Schema

```text
users(
  id PK,
  full_name,
  email UNIQUE,
  password_hash,
  role,
  created_at,
  updated_at
)

hubs(
  id PK,
  name UNIQUE,
  city,
  address,
  latitude,
  longitude
)

drivers(
  id PK,
  user_id FK -> users.id UNIQUE,
  license_number UNIQUE,
  phone,
  home_hub_id FK -> hubs.id,
  is_available
)

vehicles(
  id PK,
  registration_number UNIQUE,
  vehicle_type,
  capacity_kg,
  current_hub_id FK -> hubs.id,
  is_available
)

shipments(
  id PK,
  tracking_number UNIQUE,
  customer_id FK -> users.id,
  origin_hub_id FK -> hubs.id,
  destination_hub_id FK -> hubs.id,
  sender/receiver fields,
  weight_kg,
  service_type,
  status,
  expected_delivery_date,
  delivered_at
)

shipment_events(
  id PK,
  shipment_id FK -> shipments.id,
  status,
  location,
  notes,
  event_time
)

delivery_assignments(
  id PK,
  shipment_id FK -> shipments.id UNIQUE,
  driver_id FK -> drivers.id,
  vehicle_id FK -> vehicles.id,
  assigned_by FK -> users.id
)

payments(
  id PK,
  shipment_id FK -> shipments.id UNIQUE,
  method,
  amount,
  status,
  collected_at
)

audit_logs(
  id PK,
  table_name,
  record_id,
  action,
  old_data JSONB,
  new_data JSONB
)

driver_locations(
  id PK,
  driver_id FK -> drivers.id,
  shipment_id FK -> shipments.id,
  latitude,
  longitude,
  speed_kmh,
  recorded_at
)
```

