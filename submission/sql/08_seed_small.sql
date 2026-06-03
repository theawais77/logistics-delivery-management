-- 08_seed_small.sql
-- Small sample data for demos. Password for seeded users is: password

INSERT INTO users (full_name, email, password_hash, role) VALUES
  ('Admin User', 'admin@ldm.test', '$2a$10$rLI9pnoY2cUzbY.7p2q5xuRI1eGkSgdd6e5lqWsGvALg0.vvfJASC', 'admin'),
  ('Staff User', 'staff@ldm.test', '$2a$10$rLI9pnoY2cUzbY.7p2q5xuRI1eGkSgdd6e5lqWsGvALg0.vvfJASC', 'staff'),
  ('Ali Khan', 'ali@ldm.test', '$2a$10$rLI9pnoY2cUzbY.7p2q5xuRI1eGkSgdd6e5lqWsGvALg0.vvfJASC', 'driver'),
  ('Sara Ahmed', 'sara@ldm.test', '$2a$10$rLI9pnoY2cUzbY.7p2q5xuRI1eGkSgdd6e5lqWsGvALg0.vvfJASC', 'driver'),
  ('Customer One', 'customer@ldm.test', '$2a$10$rLI9pnoY2cUzbY.7p2q5xuRI1eGkSgdd6e5lqWsGvALg0.vvfJASC', 'customer')
ON CONFLICT (email) DO UPDATE
SET password_hash = EXCLUDED.password_hash, role = EXCLUDED.role, updated_at = NOW();

INSERT INTO hubs (name, city, address, latitude, longitude) VALUES
  ('Karachi Central Hub', 'Karachi', 'Shahrah-e-Faisal, Karachi', 24.860700, 67.001100),
  ('Lahore North Hub', 'Lahore', 'Gulberg III, Lahore', 31.549700, 74.343600),
  ('Islamabad Main Hub', 'Islamabad', 'Blue Area, Islamabad', 33.684400, 73.047900),
  ('Peshawar Express Hub', 'Peshawar', 'University Road, Peshawar', 34.015100, 71.524900)
ON CONFLICT (name) DO UPDATE
SET city = EXCLUDED.city, address = EXCLUDED.address, latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude;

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

SELECT * FROM create_logistics_shipment(
  (SELECT id FROM users WHERE email = 'customer@ldm.test'),
  'Customer One', '+92-301-0000001', 'Hamza Malik', '+92-321-0000001',
  'Model Town, Lahore',
  (SELECT id FROM hubs WHERE name = 'Karachi Central Hub'),
  (SELECT id FROM hubs WHERE name = 'Lahore North Hub'),
  3.5, 'express', 'cod', 1800
);

SELECT * FROM create_logistics_shipment(
  (SELECT id FROM users WHERE email = 'customer@ldm.test'),
  'Customer One', '+92-301-0000001', 'Ayesha Noor', '+92-321-0000002',
  'F-7, Islamabad',
  (SELECT id FROM hubs WHERE name = 'Karachi Central Hub'),
  (SELECT id FROM hubs WHERE name = 'Islamabad Main Hub'),
  1.2, 'overnight', 'prepaid', 2500
);

