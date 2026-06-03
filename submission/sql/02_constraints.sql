-- 02_constraints.sql
-- Additional integrity constraints and comments for database-level correctness.
-- Concept: constraints.
-- Why useful: the database rejects invalid logistics data even if an application bug sends it.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_shipments_delivered_time'
  ) THEN
    ALTER TABLE shipments
      ADD CONSTRAINT chk_shipments_delivered_time
      CHECK (
        (status = 'delivered' AND delivered_at IS NOT NULL)
        OR status <> 'delivered'
      ) NOT VALID;
  END IF;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_cod_not_precollected_without_time'
  ) THEN
    ALTER TABLE payments
      ADD CONSTRAINT chk_cod_not_precollected_without_time
      CHECK (
        method <> 'cod'
        OR status <> 'collected'
        OR collected_at IS NOT NULL
      ) NOT VALID;
  END IF;
END;
$$;

COMMENT ON TABLE shipments IS
  'Core shipment entity. Normalized links to hubs, customer, payments, events, and assignments.';

COMMENT ON TABLE shipment_events IS
  'One-to-many tracking history. Separating events from shipments satisfies 1NF and preserves history.';

COMMENT ON TABLE delivery_assignments IS
  'One shipment can have one active assignment. UNIQUE(shipment_id) prevents duplicate assignment.';

COMMENT ON TABLE audit_logs IS
  'Append-only audit table populated by triggers for accountability and database-side history.';
