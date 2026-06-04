-- Rich demo dataset for presentation/screenshots.
-- Idempotent: safe to re-run. Generates ~40 shipments across the full
-- lifecycle, with payments, tracking events, driver assignments, and GPS
-- paths so every dashboard, table, chart, and map looks production-grade.
--
-- Run AFTER schema + seed + geo:
--   npm run db:schema && npm run db:seed && npm run db:geo && npm run db:demo

-- Extra vehicles so assignments have variety.
INSERT INTO vehicles (registration_number, vehicle_type, capacity_kg, current_hub_id)
SELECT 'KHI-LOG-104', 'truck', 1500, id FROM hubs WHERE name = 'Karachi Central Hub'
ON CONFLICT (registration_number) DO NOTHING;
INSERT INTO vehicles (registration_number, vehicle_type, capacity_kg, current_hub_id)
SELECT 'PEW-LOG-405', 'van', 700, id FROM hubs WHERE name = 'Peshawar Express Hub'
ON CONFLICT (registration_number) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Shipments: 40 rows spread across statuses, routes, services, and dates.
-- ---------------------------------------------------------------------------
WITH cfg AS (
  SELECT
    (SELECT id FROM users WHERE email = 'customer@ldm.test') AS cust,
    ARRAY(SELECT id FROM hubs ORDER BY id) AS hubs
),
recv(name, phone, addr) AS (
  VALUES
    ('Hamza Malik', '+92-321-1000001', 'Model Town, Lahore'),
    ('Ayesha Noor', '+92-321-1000002', 'F-7 Markaz, Islamabad'),
    ('Bilal Shah', '+92-321-1000003', 'Johar Town, Lahore'),
    ('Fatima Riaz', '+92-321-1000004', 'Clifton Block 5, Karachi'),
    ('Usman Tariq', '+92-321-1000005', 'University Road, Peshawar'),
    ('Zainab Iqbal', '+92-321-1000006', 'DHA Phase 6, Karachi'),
    ('Ahmed Raza', '+92-321-1000007', 'Bahria Town, Rawalpindi'),
    ('Maryam Javed', '+92-321-1000008', 'Gulberg III, Lahore')
),
gen AS (
  SELECT
    g,
    'LDM-SEED-' || lpad(g::text, 4, '0') AS tracking_number,
    c.cust,
    c.hubs[1 + (g % array_length(c.hubs, 1))] AS origin_hub_id,
    c.hubs[1 + ((g + 2) % array_length(c.hubs, 1))] AS destination_hub_id,
    (ARRAY['standard','express','overnight'])[1 + (g % 3)] AS service_type,
    (ARRAY[
      'created','assigned','picked_up','in_transit','arrived_at_hub',
      'out_for_delivery','delivered','delivered','delivered','in_transit',
      'delayed','cancelled'
    ])[1 + (g % 12)] AS status,
    round((1 + (g % 25) + random())::numeric, 1) AS weight_kg,
    (SELECT name FROM recv OFFSET (g % 8) LIMIT 1) AS rname,
    (SELECT phone FROM recv OFFSET (g % 8) LIMIT 1) AS rphone,
    (SELECT addr FROM recv OFFSET (g % 8) LIMIT 1) AS raddr,
    NOW() - make_interval(days => (g % 28), hours => (g % 12)) AS created_at
  FROM cfg c, generate_series(1, 40) g
)
INSERT INTO shipments (
  tracking_number, customer_id, sender_name, sender_phone, receiver_name, receiver_phone,
  receiver_address, origin_hub_id, destination_hub_id, weight_kg, service_type, status,
  expected_delivery_date, delivered_at, created_at, updated_at
)
SELECT
  tracking_number, cust, 'Customer One', '+92-301-0000001', rname, rphone,
  raddr, origin_hub_id, destination_hub_id, weight_kg, service_type, status,
  CASE
    WHEN status IN ('delayed') THEN (created_at + make_interval(days => 1))::date
    WHEN status IN ('delivered') THEN (created_at + make_interval(days => 2))::date
    ELSE (CURRENT_DATE + (1 + (g % 5)))
  END AS expected_delivery_date,
  CASE WHEN status = 'delivered' THEN created_at + make_interval(days => 2) ELSE NULL END,
  created_at,
  created_at
FROM gen
ON CONFLICT (tracking_number) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Payments: one per seeded shipment. COD pending unless delivered.
-- ---------------------------------------------------------------------------
INSERT INTO payments (shipment_id, method, amount, status, collected_at)
SELECT
  s.id,
  (ARRAY['cod','prepaid'])[1 + (s.id % 2)],
  round((800 + (s.id % 20) * 150 + random() * 400)::numeric, 0),
  CASE
    WHEN (ARRAY['cod','prepaid'])[1 + (s.id % 2)] = 'prepaid' THEN 'collected'
    WHEN s.status = 'delivered' THEN 'collected'
    ELSE 'pending'
  END,
  CASE WHEN s.status = 'delivered' THEN s.delivered_at ELSE NULL END
FROM shipments s
WHERE s.tracking_number LIKE 'LDM-SEED-%'
ON CONFLICT (shipment_id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Tracking events: full lifecycle prefix for happy-path shipments.
-- ---------------------------------------------------------------------------
WITH ord(status, n) AS (
  VALUES
    ('created',1),('assigned',2),('picked_up',3),('in_transit',4),
    ('arrived_at_hub',5),('out_for_delivery',6),('delivered',7)
)
INSERT INTO shipment_events (shipment_id, status, location, notes, event_time)
SELECT s.id, o.status, h.name, 'Auto-seeded lifecycle event', s.created_at + make_interval(hours => o.n * 6)
FROM shipments s
JOIN ord cur ON cur.status = s.status
JOIN ord o ON o.n <= cur.n
JOIN hubs h ON h.id = s.origin_hub_id
WHERE s.tracking_number LIKE 'LDM-SEED-%'
  AND NOT EXISTS (SELECT 1 FROM shipment_events e WHERE e.shipment_id = s.id);

-- Single event for off-path shipments (delayed/cancelled) so timeline isn't empty.
INSERT INTO shipment_events (shipment_id, status, location, notes, event_time)
SELECT s.id, s.status, h.name, 'Auto-seeded event', s.created_at + make_interval(hours => 6)
FROM shipments s
JOIN hubs h ON h.id = s.origin_hub_id
WHERE s.tracking_number LIKE 'LDM-SEED-%'
  AND s.status IN ('delayed', 'cancelled')
  AND NOT EXISTS (SELECT 1 FROM shipment_events e WHERE e.shipment_id = s.id);

-- ---------------------------------------------------------------------------
-- Driver assignments: every shipment past 'created' (except cancelled).
-- ---------------------------------------------------------------------------
WITH d AS (SELECT array_agg(id ORDER BY id) ids FROM drivers),
     v AS (SELECT array_agg(id ORDER BY id) ids FROM vehicles)
INSERT INTO delivery_assignments (shipment_id, driver_id, vehicle_id, assigned_by, assigned_at, completed_at)
SELECT
  s.id,
  d.ids[1 + (s.id % array_length(d.ids, 1))],
  v.ids[1 + (s.id % array_length(v.ids, 1))],
  (SELECT id FROM users WHERE email = 'staff@ldm.test'),
  s.created_at + make_interval(hours => 5),
  CASE WHEN s.status = 'delivered' THEN s.delivered_at ELSE NULL END
FROM shipments s, d, v
WHERE s.tracking_number LIKE 'LDM-SEED-%'
  AND s.status NOT IN ('created', 'cancelled')
ON CONFLICT (shipment_id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- GPS paths: 18 interpolated points for in-flight shipments so the map moves.
-- ---------------------------------------------------------------------------
WITH active AS (
  SELECT da.shipment_id, da.driver_id,
         oh.latitude AS o_lat, oh.longitude AS o_lng,
         dh.latitude AS d_lat, dh.longitude AS d_lng
  FROM delivery_assignments da
  JOIN shipments s ON s.id = da.shipment_id
  JOIN hubs oh ON oh.id = s.origin_hub_id
  JOIN hubs dh ON dh.id = s.destination_hub_id
  WHERE s.tracking_number LIKE 'LDM-SEED-%'
    AND s.status IN ('in_transit', 'out_for_delivery', 'arrived_at_hub')
    AND NOT EXISTS (SELECT 1 FROM driver_locations dl WHERE dl.shipment_id = da.shipment_id)
)
INSERT INTO driver_locations (driver_id, shipment_id, latitude, longitude, speed_kmh, recorded_at)
SELECT
  a.driver_id,
  a.shipment_id,
  a.o_lat + (a.d_lat - a.o_lat) * (step / 17.0) + (random() - 0.5) * 0.01,
  a.o_lng + (a.d_lng - a.o_lng) * (step / 17.0) + (random() - 0.5) * 0.01,
  round((40 + random() * 50)::numeric, 1),
  NOW() - make_interval(mins => (17 - step) * 12)
FROM active a, generate_series(0, 17) step;
