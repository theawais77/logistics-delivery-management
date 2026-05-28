# Logistics & Delivery Management System

## 1. Introduction

The Logistics & Delivery Management System manages parcel shipment creation, tracking, hub movement, driver assignment, and payment status. The project is designed for an Advanced Database Management Systems course, so the main emphasis is PostgreSQL database design and advanced SQL behavior rather than frontend complexity.

## 2. Technology Stack

- Frontend and backend: Next.js
- Database: Neon PostgreSQL
- Database access: `node-postgres` (`pg`) with raw parameterized SQL
- Authentication: JWT with hashed passwords
- Validation: Zod

## 3. Database Schema

Core tables:

- `users`: system users and roles
- `hubs`: logistics branch locations
- `drivers`: driver profiles linked to users
- `vehicles`: vehicles with capacity and current hub
- `shipments`: main parcel records
- `shipment_events`: normalized tracking history
- `delivery_assignments`: shipment-driver-vehicle assignments
- `payments`: COD/prepaid payment records
- `audit_logs`: trigger-based shipment status audit trail

Relationships use primary keys, foreign keys, unique constraints, and check constraints. Shipment tracking events are stored separately from shipments to maintain normalized historical data.

## 4. Normalization

The design avoids repeated data by separating users, hubs, drivers, vehicles, shipments, events, payments, and assignments. Shipment events are one-to-many with shipments, and payment is one-to-one with shipment. Driver data is separated from user login data so authentication and logistics operations remain independent.

## 5. ACID Properties

- Atomicity: shipment creation inserts shipment, payment, and initial tracking event inside one transaction.
- Consistency: check constraints prevent invalid shipment statuses, payment states, vehicle types, and negative weights/amounts.
- Isolation: driver assignment uses `SELECT ... FOR UPDATE` to lock rows and prevent duplicate assignment under concurrent requests.
- Durability: once committed, records remain stored in Neon PostgreSQL.

## 6. Concurrency Control

The assignment API locks the selected shipment row:

```sql
SELECT id, status
FROM shipments
WHERE id = $1
FOR UPDATE;
```

The transaction then checks whether the shipment is still assignable before inserting into `delivery_assignments` and updating shipment status. If two staff users attempt the same assignment, the second transaction waits and then fails because the first transaction already changed the status.

## 7. Indexing Strategy

Indexes are defined in `src/sql/indexes.sql`.

- `tracking_number`: fast exact tracking lookup
- `status`: fast status filtering
- `(status, created_at)`: optimized shipment list filtering and sorting
- `(destination_hub_id, status)`: optimized hub workload reports
- Partial active shipment index: optimized active/delayed shipment reports
- `(shipment_id, event_time)`: optimized tracking history lookup
- `(driver_id, assigned_at)`: optimized driver performance reports

## 8. Query Optimization

Use `EXPLAIN ANALYZE` before and after running `src/sql/indexes.sql`. The reports page also exposes one optimization query plan. Important report queries are stored in `src/sql/report_queries.sql`.

Example optimization query:

```sql
EXPLAIN ANALYZE
SELECT s.id, s.tracking_number, s.status, h.name AS destination_hub
FROM shipments s
JOIN hubs h ON h.id = s.destination_hub_id
WHERE s.destination_hub_id = 2
  AND s.status IN ('created', 'assigned', 'in_transit', 'delayed')
ORDER BY s.created_at DESC;
```

## 9. Important Raw SQL Operations

- Auth register/login queries
- Shipment create transaction
- Shipment status update transaction
- Driver assignment transaction with row locks
- Report queries with joins, grouping, filtering, and aggregation

## 10. Frontend Screens

The frontend includes:

- Login/register
- Dashboard
- Shipment list and search
- Shipment creation
- Shipment tracking detail
- Driver assignment
- Reports and `EXPLAIN ANALYZE`

## 11. Conclusion

This project demonstrates a practical logistics domain while keeping the database as the main focus. It includes schema design, constraints, normalized tables, transactions, concurrency control, indexing, query optimization, and SQL-based reporting.
