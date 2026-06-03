-- 03_triggers.sql
-- Triggers for automated database behavior.
-- Concept: triggers.
-- Why useful: repeated rules are enforced inside PostgreSQL, not only in frontend/backend code.

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION validate_shipment_status_transition()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    IF OLD.status IN ('delivered', 'cancelled') AND NEW.status <> OLD.status THEN
      RAISE EXCEPTION 'Cannot change shipment % after terminal status %', OLD.id, OLD.status;
    END IF;

    IF OLD.status = 'created'
       AND NEW.status NOT IN ('assigned', 'picked_up', 'cancelled', 'delayed', 'created') THEN
      RAISE EXCEPTION 'Invalid shipment status transition: % -> %', OLD.status, NEW.status;
    END IF;

    IF NEW.status = 'delivered' AND NEW.delivered_at IS NULL THEN
      NEW.delivered_at = NOW();
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION log_shipment_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO audit_logs(table_name, record_id, action, old_data, new_data)
    VALUES (
      'shipments',
      NEW.id,
      'STATUS_CHANGE',
      jsonb_build_object('status', OLD.status, 'delivered_at', OLD.delivered_at),
      jsonb_build_object('status', NEW.status, 'delivered_at', NEW.delivered_at)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_hubs_updated_at ON hubs;
CREATE TRIGGER trg_hubs_updated_at BEFORE UPDATE ON hubs
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_drivers_updated_at ON drivers;
CREATE TRIGGER trg_drivers_updated_at BEFORE UPDATE ON drivers
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_vehicles_updated_at ON vehicles;
CREATE TRIGGER trg_vehicles_updated_at BEFORE UPDATE ON vehicles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_shipments_validate_status ON shipments;
CREATE TRIGGER trg_shipments_validate_status BEFORE UPDATE ON shipments
FOR EACH ROW EXECUTE FUNCTION validate_shipment_status_transition();

DROP TRIGGER IF EXISTS trg_shipments_updated_at ON shipments;
CREATE TRIGGER trg_shipments_updated_at BEFORE UPDATE ON shipments
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_payments_updated_at ON payments;
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON payments
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_shipments_audit_status ON shipments;
CREATE TRIGGER trg_shipments_audit_status AFTER UPDATE ON shipments
FOR EACH ROW EXECUTE FUNCTION log_shipment_status_change();

