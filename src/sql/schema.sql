CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'staff', 'driver', 'customer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hubs (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS drivers (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  license_number TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  home_hub_id BIGINT NOT NULL REFERENCES hubs(id),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicles (
  id BIGSERIAL PRIMARY KEY,
  registration_number TEXT NOT NULL UNIQUE,
  vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('bike', 'van', 'truck')),
  capacity_kg NUMERIC(10,2) NOT NULL CHECK (capacity_kg > 0),
  current_hub_id BIGINT NOT NULL REFERENCES hubs(id),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shipments (
  id BIGSERIAL PRIMARY KEY,
  tracking_number TEXT NOT NULL UNIQUE,
  customer_id BIGINT REFERENCES users(id),
  sender_name TEXT NOT NULL,
  sender_phone TEXT NOT NULL,
  receiver_name TEXT NOT NULL,
  receiver_phone TEXT NOT NULL,
  receiver_address TEXT NOT NULL,
  origin_hub_id BIGINT NOT NULL REFERENCES hubs(id),
  destination_hub_id BIGINT NOT NULL REFERENCES hubs(id),
  weight_kg NUMERIC(10,2) NOT NULL CHECK (weight_kg > 0),
  service_type TEXT NOT NULL CHECK (service_type IN ('standard', 'express', 'overnight')),
  status TEXT NOT NULL DEFAULT 'created' CHECK (
    status IN (
      'created',
      'assigned',
      'picked_up',
      'in_transit',
      'arrived_at_hub',
      'out_for_delivery',
      'delivered',
      'cancelled',
      'delayed'
    )
  ),
  expected_delivery_date DATE NOT NULL,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (origin_hub_id <> destination_hub_id)
);

CREATE TABLE IF NOT EXISTS shipment_events (
  id BIGSERIAL PRIMARY KEY,
  shipment_id BIGINT NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (
    status IN (
      'created',
      'assigned',
      'picked_up',
      'in_transit',
      'arrived_at_hub',
      'out_for_delivery',
      'delivered',
      'cancelled',
      'delayed'
    )
  ),
  location TEXT NOT NULL,
  notes TEXT,
  event_time TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS delivery_assignments (
  id BIGSERIAL PRIMARY KEY,
  shipment_id BIGINT NOT NULL UNIQUE REFERENCES shipments(id) ON DELETE CASCADE,
  driver_id BIGINT NOT NULL REFERENCES drivers(id),
  vehicle_id BIGINT NOT NULL REFERENCES vehicles(id),
  assigned_by BIGINT REFERENCES users(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS payments (
  id BIGSERIAL PRIMARY KEY,
  shipment_id BIGINT NOT NULL UNIQUE REFERENCES shipments(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('prepaid', 'cod')),
  amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'collected', 'refunded', 'waived')),
  collected_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  table_name TEXT NOT NULL,
  record_id BIGINT NOT NULL,
  action TEXT NOT NULL,
  old_data JSONB,
  new_data JSONB,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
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
      jsonb_build_object('status', OLD.status),
      jsonb_build_object('status', NEW.status)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_hubs_updated_at ON hubs;
CREATE TRIGGER trg_hubs_updated_at
BEFORE UPDATE ON hubs
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_drivers_updated_at ON drivers;
CREATE TRIGGER trg_drivers_updated_at
BEFORE UPDATE ON drivers
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_vehicles_updated_at ON vehicles;
CREATE TRIGGER trg_vehicles_updated_at
BEFORE UPDATE ON vehicles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_shipments_updated_at ON shipments;
CREATE TRIGGER trg_shipments_updated_at
BEFORE UPDATE ON shipments
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_payments_updated_at ON payments;
CREATE TRIGGER trg_payments_updated_at
BEFORE UPDATE ON payments
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_shipments_audit_status ON shipments;
CREATE TRIGGER trg_shipments_audit_status
AFTER UPDATE ON shipments
FOR EACH ROW EXECUTE FUNCTION log_shipment_status_change();

-- Status state machine: reject illegal status transitions at the DB layer.
-- Full transition table + notes in src/sql/status_state_machine.sql
-- (kept in sync with src/lib/shipment-status.ts).
CREATE OR REPLACE FUNCTION enforce_shipment_status_transition()
RETURNS TRIGGER AS $$
DECLARE
  allowed TEXT[];
BEGIN
  -- Demo routes opt out per-session: SET ldm.bypass_state_machine = 'on';
  IF current_setting('ldm.bypass_state_machine', true) = 'on' THEN
    RETURN NEW;
  END IF;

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
    ELSE ARRAY[]::TEXT[]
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
