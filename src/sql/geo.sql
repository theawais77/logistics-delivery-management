-- Adds geo coordinates for hubs/shipments and a driver-location time series.

ALTER TABLE hubs ADD COLUMN IF NOT EXISTS latitude NUMERIC(9,6);
ALTER TABLE hubs ADD COLUMN IF NOT EXISTS longitude NUMERIC(9,6);

ALTER TABLE shipments ADD COLUMN IF NOT EXISTS receiver_latitude NUMERIC(9,6);
ALTER TABLE shipments ADD COLUMN IF NOT EXISTS receiver_longitude NUMERIC(9,6);

UPDATE hubs SET latitude = 24.8607, longitude = 67.0011 WHERE name = 'Karachi Central Hub' AND latitude IS NULL;
UPDATE hubs SET latitude = 31.5497, longitude = 74.3436 WHERE name = 'Lahore North Hub'    AND latitude IS NULL;
UPDATE hubs SET latitude = 33.6844, longitude = 73.0479 WHERE name = 'Islamabad Main Hub'  AND latitude IS NULL;
UPDATE hubs SET latitude = 34.0151, longitude = 71.5249 WHERE name = 'Peshawar Express Hub' AND latitude IS NULL;

UPDATE shipments s
   SET receiver_latitude = h.latitude + (random() - 0.5) * 0.05,
       receiver_longitude = h.longitude + (random() - 0.5) * 0.05
  FROM hubs h
 WHERE h.id = s.destination_hub_id
   AND s.receiver_latitude IS NULL;

CREATE TABLE IF NOT EXISTS driver_locations (
  id BIGSERIAL PRIMARY KEY,
  driver_id BIGINT NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  shipment_id BIGINT REFERENCES shipments(id) ON DELETE SET NULL,
  latitude NUMERIC(9,6) NOT NULL,
  longitude NUMERIC(9,6) NOT NULL,
  speed_kmh NUMERIC(5,2),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_driver_locations_driver_time
  ON driver_locations(driver_id, recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_driver_locations_shipment_time
  ON driver_locations(shipment_id, recorded_at);

-- Seed a synthetic path per assigned shipment so the map has something to show.
-- Interpolates 20 points between origin and destination hub coords with random jitter.
WITH active AS (
  SELECT da.shipment_id, da.driver_id,
         oh.latitude AS olat, oh.longitude AS olng,
         dh.latitude AS dlat, dh.longitude AS dlng
    FROM delivery_assignments da
    JOIN shipments s ON s.id = da.shipment_id
    JOIN hubs oh ON oh.id = s.origin_hub_id
    JOIN hubs dh ON dh.id = s.destination_hub_id
   WHERE s.status NOT IN ('delivered','cancelled')
)
INSERT INTO driver_locations(driver_id, shipment_id, latitude, longitude, speed_kmh, recorded_at)
SELECT a.driver_id,
       a.shipment_id,
       a.olat + ((a.dlat - a.olat) * (gs::numeric / 20)) + (random() - 0.5) * 0.02,
       a.olng + ((a.dlng - a.olng) * (gs::numeric / 20)) + (random() - 0.5) * 0.02,
       30 + random() * 40,
       NOW() - ((20 - gs) * interval '3 minutes')
  FROM active a
  CROSS JOIN generate_series(0, 20) AS gs
  WHERE NOT EXISTS (
    SELECT 1 FROM driver_locations dl
     WHERE dl.shipment_id = a.shipment_id
  );
