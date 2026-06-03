# Logistics & Delivery Management System

## Project Overview

The Logistics & Delivery Management System manages parcel creation, hub routing, driver assignment, shipment tracking, GPS/location history, and payment collection. The project is designed for the Advanced Database Management Systems Lab, so the main focus is the PostgreSQL database component rather than frontend styling.

## Database Objective

The database must support:

- secure users and roles
- normalized shipment records
- hub-to-hub parcel movement
- shipment tracking history
- driver and vehicle assignment
- COD/prepaid payment lifecycle
- audit history for important updates
- reporting and query optimization
- concurrency-safe assignment of drivers

## Main Database Tables

- `users`: authentication and role information
- `hubs`: logistics branches/cities
- `drivers`: driver profile linked to a user
- `vehicles`: fleet records
- `shipments`: main parcel entity
- `shipment_events`: tracking history
- `delivery_assignments`: shipment-driver-vehicle assignment
- `payments`: payment record for each shipment
- `audit_logs`: trigger-generated history
- `driver_locations`: GPS/time-series location records

## Advanced Concepts Implemented

1. Normalization up to 3NF
2. Constraints and referential integrity
3. Stored functions/procedures
4. Transactions and ACID properties
5. Row-level locking and concurrency control
6. Triggers and audit logging
7. B-tree, partial, GIN, and BRIN indexes
8. Views and materialized views
9. Query optimization with `EXPLAIN ANALYZE`
10. Partitioning for time-series data

## How Database Supports Project Requirements

The database supports real logistics workflows. Shipment creation uses a stored function to insert shipment, payment, and first event together. Driver assignment uses row-level locks so two staff users cannot assign the same shipment. Tracking history is stored in a separate event table, making the design normalized and audit-friendly. Reports use views, materialized views, and indexes to support faster analysis.

## Submission Files

- SQL scripts are in `submission/sql`.
- Documentation is in `submission/docs`.
- Evidence/demo notes are in `submission/evidence`.

## Conclusion

This project demonstrates a complete PostgreSQL database with advanced DBMS concepts applied to a realistic logistics domain. The design emphasizes correctness, performance, concurrency safety, and maintainable reporting.

