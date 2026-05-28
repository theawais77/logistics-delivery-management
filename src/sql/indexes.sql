CREATE UNIQUE INDEX IF NOT EXISTS idx_shipments_tracking_number
  ON shipments(tracking_number);

CREATE INDEX IF NOT EXISTS idx_shipments_status
  ON shipments(status);

CREATE INDEX IF NOT EXISTS idx_shipments_status_created_at
  ON shipments(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_shipments_destination_status
  ON shipments(destination_hub_id, status);

CREATE INDEX IF NOT EXISTS idx_shipments_active
  ON shipments(expected_delivery_date, destination_hub_id)
  WHERE status NOT IN ('delivered', 'cancelled');

CREATE INDEX IF NOT EXISTS idx_shipment_events_shipment_time
  ON shipment_events(shipment_id, event_time DESC);

CREATE INDEX IF NOT EXISTS idx_assignments_driver_date
  ON delivery_assignments(driver_id, assigned_at DESC);

CREATE INDEX IF NOT EXISTS idx_payments_method_status
  ON payments(method, status);
