-- Shipment status state machine enforced at the database layer.
-- A BEFORE UPDATE trigger rejects any status change that is not a legal
-- transition, so invalid jumps (e.g. created -> delivered) are impossible
-- regardless of which client issues the UPDATE.
--
-- Keep the transition table in sync with src/lib/shipment-status.ts.

CREATE OR REPLACE FUNCTION enforce_shipment_status_transition()
RETURNS TRIGGER AS $$
DECLARE
  allowed TEXT[];
BEGIN
  -- Escape hatch for ADBMS demo routes (trigger/concurrency playgrounds)
  -- that intentionally set arbitrary statuses. They opt out per-session with
  --   SET ldm.bypass_state_machine = 'on';
  IF current_setting('ldm.bypass_state_machine', true) = 'on' THEN
    RETURN NEW;
  END IF;

  -- No status change: nothing to validate.
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  allowed := CASE OLD.status
    WHEN 'created'          THEN ARRAY['assigned', 'cancelled']
    WHEN 'assigned'         THEN ARRAY['picked_up', 'cancelled']
    WHEN 'picked_up'        THEN ARRAY['in_transit', 'delayed', 'cancelled']
    WHEN 'in_transit'       THEN ARRAY['arrived_at_hub', 'delayed', 'cancelled']
    WHEN 'arrived_at_hub'   THEN ARRAY['out_for_delivery', 'in_transit', 'delayed', 'cancelled']
    WHEN 'out_for_delivery' THEN ARRAY['delivered', 'delayed', 'cancelled']
    WHEN 'delayed'          THEN ARRAY['in_transit', 'out_for_delivery', 'cancelled']
    ELSE ARRAY[]::TEXT[]  -- delivered / cancelled are terminal
  END;

  IF NOT (NEW.status = ANY(allowed)) THEN
    RAISE EXCEPTION 'Invalid shipment status transition: % -> %', OLD.status, NEW.status
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_shipments_status_transition ON shipments;
CREATE TRIGGER trg_shipments_status_transition
BEFORE UPDATE OF status ON shipments
FOR EACH ROW EXECUTE FUNCTION enforce_shipment_status_transition();
