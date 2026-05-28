INSERT INTO users (full_name, email, password_hash, role) VALUES
  ('Admin User', 'admin@ldm.test', '$2a$10$rLI9pnoY2cUzbY.7p2q5xuRI1eGkSgdd6e5lqWsGvALg0.vvfJASC', 'admin'),
  ('Staff User', 'staff@ldm.test', '$2a$10$rLI9pnoY2cUzbY.7p2q5xuRI1eGkSgdd6e5lqWsGvALg0.vvfJASC', 'staff'),
  ('Ali Khan', 'ali@ldm.test', '$2a$10$rLI9pnoY2cUzbY.7p2q5xuRI1eGkSgdd6e5lqWsGvALg0.vvfJASC', 'driver'),
  ('Sara Ahmed', 'sara@ldm.test', '$2a$10$rLI9pnoY2cUzbY.7p2q5xuRI1eGkSgdd6e5lqWsGvALg0.vvfJASC', 'driver'),
  ('Customer One', 'customer@ldm.test', '$2a$10$rLI9pnoY2cUzbY.7p2q5xuRI1eGkSgdd6e5lqWsGvALg0.vvfJASC', 'customer')
ON CONFLICT (email) DO UPDATE
SET password_hash = EXCLUDED.password_hash,
    role = EXCLUDED.role,
    updated_at = NOW();

INSERT INTO hubs (name, city, address) VALUES
  ('Karachi Central Hub', 'Karachi', 'Shahrah-e-Faisal, Karachi'),
  ('Lahore North Hub', 'Lahore', 'Gulberg III, Lahore'),
  ('Islamabad Main Hub', 'Islamabad', 'Blue Area, Islamabad'),
  ('Peshawar Express Hub', 'Peshawar', 'University Road, Peshawar')
ON CONFLICT (name) DO NOTHING;

INSERT INTO drivers (user_id, license_number, phone, home_hub_id)
SELECT u.id, 'LIC-KHI-1001', '+92-300-1111111', h.id
FROM users u, hubs h
WHERE u.email = 'ali@ldm.test' AND h.name = 'Karachi Central Hub'
ON CONFLICT (license_number) DO NOTHING;

INSERT INTO drivers (user_id, license_number, phone, home_hub_id)
SELECT u.id, 'LIC-LHR-2001', '+92-300-2222222', h.id
FROM users u, hubs h
WHERE u.email = 'sara@ldm.test' AND h.name = 'Lahore North Hub'
ON CONFLICT (license_number) DO NOTHING;

INSERT INTO vehicles (registration_number, vehicle_type, capacity_kg, current_hub_id)
SELECT 'KHI-LOG-101', 'van', 600, id FROM hubs WHERE name = 'Karachi Central Hub'
ON CONFLICT (registration_number) DO NOTHING;

INSERT INTO vehicles (registration_number, vehicle_type, capacity_kg, current_hub_id)
SELECT 'LHR-LOG-202', 'truck', 1200, id FROM hubs WHERE name = 'Lahore North Hub'
ON CONFLICT (registration_number) DO NOTHING;

INSERT INTO vehicles (registration_number, vehicle_type, capacity_kg, current_hub_id)
SELECT 'ISB-LOG-303', 'bike', 40, id FROM hubs WHERE name = 'Islamabad Main Hub'
ON CONFLICT (registration_number) DO NOTHING;

WITH base AS (
  SELECT
    (SELECT id FROM users WHERE email = 'customer@ldm.test') AS customer_id,
    (SELECT id FROM hubs WHERE name = 'Karachi Central Hub') AS khi,
    (SELECT id FROM hubs WHERE name = 'Lahore North Hub') AS lhr,
    (SELECT id FROM hubs WHERE name = 'Islamabad Main Hub') AS isb
)
INSERT INTO shipments (
  tracking_number, customer_id, sender_name, sender_phone, receiver_name, receiver_phone,
  receiver_address, origin_hub_id, destination_hub_id, weight_kg, service_type, status,
  expected_delivery_date
)
SELECT 'LDM-DEMO-1001', customer_id, 'Customer One', '+92-301-0000001', 'Hamza Malik', '+92-321-0000001',
       'Model Town, Lahore', khi, lhr, 3.5, 'express', 'created', CURRENT_DATE + 2
FROM base
UNION ALL
SELECT 'LDM-DEMO-1002', customer_id, 'Customer One', '+92-301-0000001', 'Ayesha Noor', '+92-321-0000002',
       'F-7, Islamabad', khi, isb, 1.2, 'overnight', 'assigned', CURRENT_DATE + 1
FROM base
UNION ALL
SELECT 'LDM-DEMO-1003', customer_id, 'Customer One', '+92-301-0000001', 'Bilal Shah', '+92-321-0000003',
       'Johar Town, Lahore', isb, lhr, 8.4, 'standard', 'delayed', CURRENT_DATE - 1
FROM base
ON CONFLICT (tracking_number) DO NOTHING;

INSERT INTO payments (shipment_id, method, amount, status)
SELECT id, 'cod', 1800, 'pending' FROM shipments WHERE tracking_number = 'LDM-DEMO-1001'
ON CONFLICT (shipment_id) DO NOTHING;

INSERT INTO payments (shipment_id, method, amount, status)
SELECT id, 'prepaid', 2500, 'collected' FROM shipments WHERE tracking_number = 'LDM-DEMO-1002'
ON CONFLICT (shipment_id) DO NOTHING;

INSERT INTO payments (shipment_id, method, amount, status)
SELECT id, 'cod', 1200, 'pending' FROM shipments WHERE tracking_number = 'LDM-DEMO-1003'
ON CONFLICT (shipment_id) DO NOTHING;

INSERT INTO shipment_events (shipment_id, status, location, notes)
SELECT id, status, 'Karachi Central Hub', 'Seeded demo tracking event'
FROM shipments
WHERE tracking_number IN ('LDM-DEMO-1001', 'LDM-DEMO-1002', 'LDM-DEMO-1003')
ON CONFLICT DO NOTHING;
