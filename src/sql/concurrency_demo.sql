-- Run this manually in two SQL tabs to demonstrate concurrency control.
-- Replace the IDs with an existing created/delayed shipment, driver, vehicle, and staff user.

BEGIN;

SELECT id, status
FROM shipments
WHERE id = 1
FOR UPDATE;

-- Keep transaction 1 open here.
-- In transaction 2, run the same SELECT FOR UPDATE and it will wait for this lock.

INSERT INTO delivery_assignments (shipment_id, driver_id, vehicle_id, assigned_by)
VALUES (1, 1, 1, 2);

UPDATE shipments
SET status = 'assigned'
WHERE id = 1;

INSERT INTO shipment_events (shipment_id, status, location, notes)
VALUES (1, 'assigned', 'Operations desk', 'Manual concurrency demo');

COMMIT;
