-- 05_indexes.sql
-- Indexing strategy for performance and query optimization.
-- Concept: B-tree, partial, GIN, and BRIN indexes.
-- Why useful: logistics systems search by tracking number, status, hub, time, and free text.

-- B-tree: exact lookup by tracking number.
CREATE UNIQUE INDEX IF NOT EXISTS idx_shipments_tracking_number
  ON shipments(tracking_number);

-- B-tree: common status filter.
CREATE INDEX IF NOT EXISTS idx_shipments_status
  ON shipments(status);

-- Composite B-tree: filter by status and sort recent shipments.
CREATE INDEX IF NOT EXISTS idx_shipments_status_created_at
  ON shipments(status, created_at DESC);

-- Composite B-tree: hub workload queries.
CREATE INDEX IF NOT EXISTS idx_shipments_destination_status
  ON shipments(destination_hub_id, status);

-- Partial index: only active shipments. Smaller than indexing every row.
CREATE INDEX IF NOT EXISTS idx_shipments_active
  ON shipments(expected_delivery_date, destination_hub_id)
  WHERE status NOT IN ('delivered', 'cancelled');

-- Tracking timeline index.
CREATE INDEX IF NOT EXISTS idx_shipment_events_shipment_time
  ON shipment_events(shipment_id, event_time DESC);

-- Driver performance and assignment history.
CREATE INDEX IF NOT EXISTS idx_assignments_driver_date
  ON delivery_assignments(driver_id, assigned_at DESC);

-- Payment collection reports.
CREATE INDEX IF NOT EXISTS idx_payments_method_status
  ON payments(method, status);

-- GIN full-text search: advanced PostgreSQL index for searching text fields.
CREATE INDEX IF NOT EXISTS idx_shipments_full_text_search
  ON shipments USING GIN (
    to_tsvector(
      'english',
      coalesce(tracking_number, '') || ' ' ||
      coalesce(sender_name, '') || ' ' ||
      coalesce(receiver_name, '') || ' ' ||
      coalesce(receiver_address, '') || ' ' ||
      coalesce(status, '') || ' ' ||
      coalesce(service_type, '')
    )
  );

-- BRIN index: efficient for large time-series tables when rows are mostly inserted in time order.
CREATE INDEX IF NOT EXISTS idx_driver_locations_recorded_brin
  ON driver_locations USING BRIN(recorded_at);

ANALYZE shipments;
ANALYZE shipment_events;
ANALYZE driver_locations;

