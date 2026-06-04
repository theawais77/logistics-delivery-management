import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { handleRouteError, jsonError } from "@/lib/http";
import { canTransition } from "@/lib/shipment-status";
import { statusSchema } from "@/lib/validators";

type Params = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, { params }: Params) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Login required.", 401);

    const { id } = await params;
    const input = statusSchema.parse(await request.json());

    const shipment = await withTransaction(async (client) => {
      const current = await client.query(`SELECT status FROM shipments WHERE id = $1`, [id]);
      if (!current.rows[0]) {
        throw new Error("Shipment not found.");
      }

      const from = current.rows[0].status as string;
      // App-layer guard for a friendly message; the DB trigger
      // enforce_shipment_status_transition is the real safety net.
      if (from !== input.status && !canTransition(from, input.status)) {
        throw new Error(`Cannot move shipment from "${from}" to "${input.status}".`);
      }

      const shipmentResult = await client.query(
        `UPDATE shipments
         SET status = $1,
             delivered_at = CASE WHEN $1 = 'delivered' THEN NOW() ELSE delivered_at END
         WHERE id = $2
         RETURNING *`,
        [input.status, id]
      );

      await client.query(
        `INSERT INTO shipment_events (shipment_id, status, location, notes)
         VALUES ($1, $2, $3, $4)`,
        [id, input.status, input.location, input.notes]
      );

      if (input.status === "delivered") {
        await client.query(
          `UPDATE payments
           SET status = CASE WHEN method = 'cod' THEN 'collected' ELSE status END,
               collected_at = CASE WHEN method = 'cod' THEN NOW() ELSE collected_at END
           WHERE shipment_id = $1`,
          [id]
        );
      }

      return shipmentResult.rows[0];
    });

    return NextResponse.json({ shipment });
  } catch (error) {
    return handleRouteError(error);
  }
}
