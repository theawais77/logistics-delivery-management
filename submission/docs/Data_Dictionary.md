# Data Dictionary

## users

Stores application users and roles.

| Column | Purpose |
|---|---|
| `id` | Primary key |
| `full_name` | User display name |
| `email` | Unique login email |
| `password_hash` | Hashed password |
| `role` | `admin`, `staff`, `driver`, or `customer` |
| `created_at`, `updated_at` | Audit timestamps |

## hubs

Stores logistics branch locations.

| Column | Purpose |
|---|---|
| `id` | Primary key |
| `name` | Unique hub name |
| `city`, `address` | Location details |
| `latitude`, `longitude` | Map/tracking support |

## drivers

Stores driver operational profile.

| Column | Purpose |
|---|---|
| `user_id` | One-to-one link to `users` |
| `license_number` | Unique license |
| `home_hub_id` | Driver base hub |
| `is_available` | Assignment availability |

## vehicles

Stores fleet records.

| Column | Purpose |
|---|---|
| `registration_number` | Unique vehicle number |
| `vehicle_type` | `bike`, `van`, or `truck` |
| `capacity_kg` | Load capacity |
| `current_hub_id` | Current hub |

## shipments

Core parcel table.

| Column | Purpose |
|---|---|
| `tracking_number` | Unique customer tracking code |
| `customer_id` | Customer who created shipment |
| `sender_*`, `receiver_*` | Parcel contact details |
| `origin_hub_id`, `destination_hub_id` | Hub route |
| `weight_kg`, `service_type` | Delivery classification |
| `status` | Current lifecycle state |
| `expected_delivery_date`, `delivered_at` | SLA dates |

## shipment_events

Stores tracking history.

| Column | Purpose |
|---|---|
| `shipment_id` | Parent shipment |
| `status` | Status at event time |
| `location` | Event location |
| `notes` | Human-readable detail |
| `event_time` | Event timestamp |

## delivery_assignments

Links shipments to drivers and vehicles.

| Column | Purpose |
|---|---|
| `shipment_id` | Shipment being assigned |
| `driver_id` | Assigned driver |
| `vehicle_id` | Assigned vehicle |
| `assigned_by` | Staff/admin user |
| `assigned_at`, `completed_at` | Assignment timeline |

## payments

Stores shipment payment lifecycle.

| Column | Purpose |
|---|---|
| `shipment_id` | One-to-one shipment link |
| `method` | `cod` or `prepaid` |
| `amount` | Payment amount |
| `status` | `pending`, `collected`, `refunded`, `waived` |
| `collected_at` | Collection timestamp |

## audit_logs

Stores trigger-generated audit history.

| Column | Purpose |
|---|---|
| `table_name` | Audited table |
| `record_id` | Changed row id |
| `action` | Type of change |
| `old_data`, `new_data` | JSONB change details |

## driver_locations

Time-series GPS data.

| Column | Purpose |
|---|---|
| `driver_id` | Driver location belongs to |
| `shipment_id` | Optional shipment being delivered |
| `latitude`, `longitude` | Location point |
| `speed_kmh` | Driver speed |
| `recorded_at` | Time of GPS point |

