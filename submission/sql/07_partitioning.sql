-- 07_partitioning.sql
-- Partitioning demo for time-series driver location history.
-- Concept: table partitioning.
-- Why useful: GPS/location records grow quickly. Partitioning lets PostgreSQL scan only relevant date ranges.

CREATE TABLE IF NOT EXISTS driver_location_history_partitioned (
  id BIGSERIAL,
  driver_id BIGINT NOT NULL,
  shipment_id BIGINT,
  latitude NUMERIC(9,6) NOT NULL,
  longitude NUMERIC(9,6) NOT NULL,
  speed_kmh NUMERIC(5,2),
  recorded_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (id, recorded_at)
) PARTITION BY RANGE (recorded_at);

CREATE TABLE IF NOT EXISTS driver_location_history_2026_05
  PARTITION OF driver_location_history_partitioned
  FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');

CREATE TABLE IF NOT EXISTS driver_location_history_2026_06
  PARTITION OF driver_location_history_partitioned
  FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');

CREATE TABLE IF NOT EXISTS driver_location_history_default
  PARTITION OF driver_location_history_partitioned
  DEFAULT;

CREATE INDEX IF NOT EXISTS idx_driver_location_history_2026_06_driver_time
  ON driver_location_history_2026_06(driver_id, recorded_at DESC);

INSERT INTO driver_location_history_partitioned(driver_id, shipment_id, latitude, longitude, speed_kmh, recorded_at)
SELECT driver_id, shipment_id, latitude, longitude, speed_kmh, recorded_at
FROM driver_locations
ON CONFLICT DO NOTHING;

-- Demo query:
-- EXPLAIN ANALYZE
-- SELECT * FROM driver_location_history_partitioned
-- WHERE recorded_at >= '2026-06-01' AND recorded_at < '2026-07-01'
-- ORDER BY recorded_at DESC;

