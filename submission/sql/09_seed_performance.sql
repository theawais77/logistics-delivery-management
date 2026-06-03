-- 09_seed_performance.sql
-- Larger sample data for query optimization demos.
-- Concept: realistic data volume.
-- Why useful: index improvements are visible only when the table has enough rows.

INSERT INTO shipments(
  tracking_number, sender_name, sender_phone, receiver_name, receiver_phone, receiver_address,
  origin_hub_id, destination_hub_id, weight_kg, service_type, status, expected_delivery_date, created_at
)
SELECT
  'LDM-PERF-' || lpad(gs::text, 8, '0'),
  'Performance Sender ' || gs,
  '+92-300-' || lpad((gs % 9999999)::text, 7, '0'),
  'Performance Receiver ' || gs,
  '+92-321-' || lpad((gs % 9999999)::text, 7, '0'),
  'Performance address ' || gs,
  o.id,
  d.id,
  (random() * 20 + 0.5)::numeric(10,2),
  (ARRAY['standard','express','overnight'])[1 + (gs % 3)],
  (ARRAY['created','assigned','picked_up','in_transit','arrived_at_hub','out_for_delivery','delivered','delayed'])[1 + (gs % 8)],
  CURRENT_DATE + ((gs % 10) - 3),
  NOW() - ((gs % 90) || ' days')::interval
FROM generate_series(1, 10000) AS gs
JOIN LATERAL (SELECT id FROM hubs ORDER BY ((gs + hubs.id) % 7) LIMIT 1) o ON true
JOIN LATERAL (SELECT id FROM hubs WHERE id <> o.id ORDER BY ((gs + hubs.id) % 5) LIMIT 1) d ON true
ON CONFLICT (tracking_number) DO NOTHING;

INSERT INTO shipment_events(shipment_id, status, location, notes, event_time)
SELECT s.id, s.status, 'Performance seed', 'Generated for EXPLAIN ANALYZE demo', s.created_at + interval '1 hour'
FROM shipments s
LEFT JOIN shipment_events e ON e.shipment_id = s.id
WHERE s.tracking_number LIKE 'LDM-PERF-%'
  AND e.id IS NULL;

ANALYZE shipments;
ANALYZE shipment_events;

