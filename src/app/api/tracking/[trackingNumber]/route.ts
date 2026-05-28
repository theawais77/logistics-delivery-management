import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { handleRouteError, jsonError } from "@/lib/http";

type Params = {
  params: Promise<{ trackingNumber: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  try {
    const { trackingNumber } = await params;
    const shipmentResult = await query(
      `SELECT s.*, oh.name AS origin_hub, dh.name AS destination_hub,
              p.method AS payment_method, p.amount, p.status AS payment_status
       FROM shipments s
       JOIN hubs oh ON oh.id = s.origin_hub_id
       JOIN hubs dh ON dh.id = s.destination_hub_id
       LEFT JOIN payments p ON p.shipment_id = s.id
       WHERE s.tracking_number = $1`,
      [trackingNumber]
    );

    const shipment = shipmentResult.rows[0];
    if (!shipment) return jsonError("Shipment not found.", 404);

    const events = await query(
      `SELECT id, status, location, notes, event_time
       FROM shipment_events
       WHERE shipment_id = $1
       ORDER BY event_time DESC`,
      [shipment.id]
    );

    return NextResponse.json({ shipment, events: events.rows });
  } catch (error) {
    return handleRouteError(error);
  }
}
