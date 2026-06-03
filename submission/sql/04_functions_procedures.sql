-- 04_functions_procedures.sql
-- Database-side business logic using PL/pgSQL.
-- Concept: stored functions/procedures.
-- Why useful: important rules can run directly inside PostgreSQL and are reusable from app, SQL console, or tests.

CREATE OR REPLACE FUNCTION create_logistics_shipment(
  p_customer_id BIGINT,
  p_sender_name TEXT,
  p_sender_phone TEXT,
  p_receiver_name TEXT,
  p_receiver_phone TEXT,
  p_receiver_address TEXT,
  p_origin_hub_id BIGINT,
  p_destination_hub_id BIGINT,
  p_weight_kg NUMERIC,
  p_service_type TEXT,
  p_payment_method TEXT,
  p_amount NUMERIC
)
RETURNS TABLE(shipment_id BIGINT, tracking_number TEXT) AS $$
DECLARE
  v_tracking TEXT;
  v_days INTEGER;
BEGIN
  -- Concept: ACID transaction behavior.
  -- PostgreSQL functions execute in the caller transaction. If any INSERT fails,
  -- all work in this function rolls back together.
  v_tracking := 'LDM-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 12));
  v_days := CASE p_service_type WHEN 'overnight' THEN 1 WHEN 'express' THEN 2 ELSE 5 END;

  INSERT INTO shipments (
    tracking_number, customer_id, sender_name, sender_phone, receiver_name, receiver_phone,
    receiver_address, origin_hub_id, destination_hub_id, weight_kg, service_type, expected_delivery_date
  )
  VALUES (
    v_tracking, p_customer_id, p_sender_name, p_sender_phone, p_receiver_name, p_receiver_phone,
    p_receiver_address, p_origin_hub_id, p_destination_hub_id, p_weight_kg, p_service_type,
    CURRENT_DATE + v_days
  )
  RETURNING id INTO shipment_id;
  tracking_number := v_tracking;

  INSERT INTO payments(shipment_id, method, amount, status, collected_at)
  VALUES (
    shipment_id,
    p_payment_method,
    p_amount,
    CASE WHEN p_payment_method = 'prepaid' THEN 'collected' ELSE 'pending' END,
    CASE WHEN p_payment_method = 'prepaid' THEN NOW() ELSE NULL END
  );

  INSERT INTO shipment_events(shipment_id, status, location, notes)
  SELECT shipment_id, 'created', h.name, 'Created through PostgreSQL stored function'
  FROM hubs h
  WHERE h.id = p_origin_hub_id;

  RETURN NEXT;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_shipment_status_db(
  p_shipment_id BIGINT,
  p_new_status TEXT,
  p_location TEXT,
  p_notes TEXT DEFAULT NULL
)
RETURNS TABLE(updated_shipment_id BIGINT, new_status TEXT) AS $$
BEGIN
  UPDATE shipments
  SET status = p_new_status,
      delivered_at = CASE WHEN p_new_status = 'delivered' THEN NOW() ELSE delivered_at END
  WHERE id = p_shipment_id
  RETURNING id, status INTO updated_shipment_id, new_status;

  IF updated_shipment_id IS NULL THEN
    RAISE EXCEPTION 'Shipment % not found', p_shipment_id;
  END IF;

  INSERT INTO shipment_events(shipment_id, status, location, notes)
  VALUES (p_shipment_id, p_new_status, p_location, COALESCE(p_notes, 'Updated through stored function'));

  IF p_new_status = 'delivered' THEN
    UPDATE payments
    SET status = CASE WHEN method = 'cod' THEN 'collected' ELSE status END,
        collected_at = CASE WHEN method = 'cod' THEN NOW() ELSE collected_at END
    WHERE shipment_id = p_shipment_id;
  END IF;

  RETURN NEXT;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION assign_driver_with_lock(
  p_shipment_id BIGINT,
  p_driver_id BIGINT,
  p_vehicle_id BIGINT,
  p_assigned_by BIGINT
)
RETURNS TABLE(assignment_id BIGINT, locked_shipment_id BIGINT) AS $$
DECLARE
  v_status TEXT;
BEGIN
  -- Concept: concurrency control.
  -- SELECT ... FOR UPDATE locks the shipment row so two staff users cannot assign it simultaneously.
  SELECT status INTO v_status
  FROM shipments
  WHERE id = p_shipment_id
  FOR UPDATE;

  IF v_status IS NULL THEN
    RAISE EXCEPTION 'Shipment % not found', p_shipment_id;
  END IF;

  IF v_status NOT IN ('created', 'delayed') THEN
    RAISE EXCEPTION 'Shipment % is not assignable. Current status: %', p_shipment_id, v_status;
  END IF;

  PERFORM 1 FROM drivers WHERE id = p_driver_id AND is_available = TRUE FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Driver % is not available', p_driver_id;
  END IF;

  PERFORM 1 FROM vehicles WHERE id = p_vehicle_id AND is_available = TRUE FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Vehicle % is not available', p_vehicle_id;
  END IF;

  INSERT INTO delivery_assignments(shipment_id, driver_id, vehicle_id, assigned_by)
  VALUES (p_shipment_id, p_driver_id, p_vehicle_id, p_assigned_by)
  RETURNING id, shipment_id INTO assignment_id, locked_shipment_id;

  UPDATE shipments SET status = 'assigned' WHERE id = p_shipment_id;

  INSERT INTO shipment_events(shipment_id, status, location, notes)
  VALUES (p_shipment_id, 'assigned', 'Operations desk', 'Assigned through PostgreSQL function with row lock');

  RETURN NEXT;
END;
$$ LANGUAGE plpgsql;
