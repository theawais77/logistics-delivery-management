import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { handleRouteError, jsonError } from "@/lib/http";
import { assignmentSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Login required.", 401);
    if (!["admin", "staff"].includes(user.role)) {
      return jsonError("Only admin or staff users can assign shipments.", 403);
    }

    const input = assignmentSchema.parse(await request.json());

    const assignment = await withTransaction(async (client) => {
      const shipmentResult = await client.query(
        `SELECT id, status
         FROM shipments
         WHERE id = $1
         FOR UPDATE`,
        [input.shipmentId]
      );

      const shipment = shipmentResult.rows[0];
      if (!shipment) throw new Error("Shipment not found.");
      if (shipment.status !== "created" && shipment.status !== "delayed") {
        throw new Error("Shipment is already assigned or no longer assignable.");
      }

      const driverResult = await client.query(
        `SELECT id FROM drivers WHERE id = $1 AND is_available = TRUE FOR UPDATE`,
        [input.driverId]
      );
      if (!driverResult.rows[0]) throw new Error("Driver is not available.");

      const vehicleResult = await client.query(
        `SELECT id FROM vehicles WHERE id = $1 AND is_available = TRUE FOR UPDATE`,
        [input.vehicleId]
      );
      if (!vehicleResult.rows[0]) throw new Error("Vehicle is not available.");

      const assignmentResult = await client.query(
        `INSERT INTO delivery_assignments (shipment_id, driver_id, vehicle_id, assigned_by)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [input.shipmentId, input.driverId, input.vehicleId, user.id]
      );

      await client.query(
        `UPDATE shipments SET status = 'assigned' WHERE id = $1`,
        [input.shipmentId]
      );

      await client.query(
        `INSERT INTO shipment_events (shipment_id, status, location, notes)
         VALUES ($1, 'assigned', 'Operations desk', 'Assigned using SELECT FOR UPDATE concurrency control')`,
        [input.shipmentId]
      );

      return assignmentResult.rows[0];
    });

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
