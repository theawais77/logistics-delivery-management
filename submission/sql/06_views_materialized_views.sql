-- 06_views_materialized_views.sql
-- Database-level report abstractions.
-- Concepts: views and materialized views.
-- Why useful: views simplify repeated joins; materialized views precompute heavier reports.

CREATE OR REPLACE VIEW vw_active_shipments AS
SELECT
  s.id,
  s.tracking_number,
  s.status,
  s.receiver_name,
  s.expected_delivery_date,
  oh.name AS origin_hub,
  dh.name AS destination_hub,
  dh.city AS destination_city
FROM shipments s
JOIN hubs oh ON oh.id = s.origin_hub_id
JOIN hubs dh ON dh.id = s.destination_hub_id
WHERE s.status NOT IN ('delivered', 'cancelled');

CREATE OR REPLACE VIEW vw_driver_performance AS
SELECT
  d.id AS driver_id,
  u.full_name AS driver_name,
  COUNT(da.id)::int AS assigned_shipments,
  COUNT(*) FILTER (WHERE s.status = 'delivered')::int AS delivered_shipments,
  COUNT(*) FILTER (WHERE s.status = 'delayed')::int AS delayed_shipments
FROM drivers d
JOIN users u ON u.id = d.user_id
LEFT JOIN delivery_assignments da ON da.driver_id = d.id
LEFT JOIN shipments s ON s.id = da.shipment_id
GROUP BY d.id, u.full_name;

CREATE OR REPLACE VIEW vw_payment_summary AS
SELECT
  method,
  status,
  COUNT(*)::int AS total_payments,
  COALESCE(SUM(amount), 0)::numeric(12,2) AS total_amount
FROM payments
GROUP BY method, status;

DROP MATERIALIZED VIEW IF EXISTS mv_hub_workload_summary;
CREATE MATERIALIZED VIEW mv_hub_workload_summary AS
SELECT
  h.id AS hub_id,
  h.name AS hub_name,
  h.city,
  COUNT(s.id)::int AS total_destination_shipments,
  COUNT(*) FILTER (WHERE s.status NOT IN ('delivered', 'cancelled'))::int AS active_shipments,
  COUNT(*) FILTER (WHERE s.expected_delivery_date < CURRENT_DATE AND s.status NOT IN ('delivered', 'cancelled'))::int AS overdue_shipments
FROM hubs h
LEFT JOIN shipments s ON s.destination_hub_id = h.id
GROUP BY h.id, h.name, h.city;

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_hub_workload_summary_hub
  ON mv_hub_workload_summary(hub_id);

-- Refresh command for demo:
-- REFRESH MATERIALIZED VIEW mv_hub_workload_summary;

