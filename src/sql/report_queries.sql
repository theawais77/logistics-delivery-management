-- Active shipments by hub
SELECT h.name, h.city, COUNT(*) AS active_shipments
FROM shipments s
JOIN hubs h ON h.id = s.destination_hub_id
WHERE s.status NOT IN ('delivered', 'cancelled')
GROUP BY h.id, h.name, h.city
ORDER BY active_shipments DESC;

-- Delayed shipments
SELECT tracking_number, receiver_name, status, expected_delivery_date
FROM shipments
WHERE status NOT IN ('delivered', 'cancelled')
  AND expected_delivery_date < CURRENT_DATE
ORDER BY expected_delivery_date;

-- Driver delivery performance
SELECT u.full_name AS driver_name,
       COUNT(da.id) AS assigned_shipments,
       COUNT(*) FILTER (WHERE s.status = 'delivered') AS delivered_shipments
FROM delivery_assignments da
JOIN drivers d ON d.id = da.driver_id
JOIN users u ON u.id = d.user_id
JOIN shipments s ON s.id = da.shipment_id
GROUP BY u.full_name
ORDER BY delivered_shipments DESC, assigned_shipments DESC;

-- COD/payment summary
SELECT method, status, COUNT(*) AS total_payments, COALESCE(SUM(amount), 0) AS total_amount
FROM payments
GROUP BY method, status
ORDER BY method, status;

-- Shipment status distribution
SELECT status, COUNT(*) AS total
FROM shipments
GROUP BY status
ORDER BY total DESC;

-- EXPLAIN example for optimization demo
EXPLAIN ANALYZE
SELECT s.id, s.tracking_number, s.status, h.name AS destination_hub
FROM shipments s
JOIN hubs h ON h.id = s.destination_hub_id
WHERE s.destination_hub_id = 2
  AND s.status IN ('created', 'assigned', 'in_transit', 'delayed')
ORDER BY s.created_at DESC;
