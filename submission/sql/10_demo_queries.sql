-- 10_demo_queries.sql
-- Demo queries for viva/presentation.

-- Normalization/demo join: shipment with hubs, payment, and assignment.
SELECT s.tracking_number, s.status, oh.name AS origin_hub, dh.name AS destination_hub,
       p.method, p.amount, p.status AS payment_status
FROM shipments s
JOIN hubs oh ON oh.id = s.origin_hub_id
JOIN hubs dh ON dh.id = s.destination_hub_id
LEFT JOIN payments p ON p.shipment_id = s.id
ORDER BY s.created_at DESC
LIMIT 10;

-- ACID commit demo: stored function inserts shipment + payment + event together.
SELECT * FROM create_logistics_shipment(
  (SELECT id FROM users WHERE email = 'customer@ldm.test'),
  'ACID Sender', '+92-300-1234567', 'ACID Receiver', '+92-321-7654321',
  'ACID demo address',
  (SELECT id FROM hubs ORDER BY id LIMIT 1),
  (SELECT id FROM hubs ORDER BY id OFFSET 1 LIMIT 1),
  2.5, 'standard', 'cod', 1500
);

-- Trigger demo: status update creates audit log.
SELECT * FROM update_shipment_status_db(
  (SELECT id FROM shipments WHERE status = 'created' ORDER BY id DESC LIMIT 1),
  'delayed',
  'Operations desk',
  'Trigger audit demo'
);

SELECT * FROM audit_logs ORDER BY changed_at DESC LIMIT 5;

-- Concurrency demo should be run in two SQL tabs.
-- Tab A:
-- BEGIN;
-- SELECT id, status FROM shipments WHERE id = 1 FOR UPDATE;
-- Keep Tab A open.
--
-- Tab B:
-- BEGIN;
-- SELECT id, status FROM shipments WHERE id = 1 FOR UPDATE;
-- This waits until Tab A commits or rolls back.

-- Query optimization before/after index.
EXPLAIN ANALYZE
SELECT id, tracking_number
FROM shipments
WHERE status = 'in_transit'
ORDER BY created_at DESC
LIMIT 50;

-- Full-text search using GIN.
EXPLAIN ANALYZE
SELECT tracking_number, receiver_name, receiver_address
FROM shipments
WHERE to_tsvector(
  'english',
  coalesce(tracking_number, '') || ' ' ||
  coalesce(sender_name, '') || ' ' ||
  coalesce(receiver_name, '') || ' ' ||
  coalesce(receiver_address, '') || ' ' ||
  coalesce(status, '') || ' ' ||
  coalesce(service_type, '')
) @@ plainto_tsquery('english', 'Lahore express');

-- Materialized view report.
REFRESH MATERIALIZED VIEW mv_hub_workload_summary;
SELECT * FROM mv_hub_workload_summary ORDER BY active_shipments DESC;

