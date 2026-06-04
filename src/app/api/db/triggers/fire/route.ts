import { NextRequest, NextResponse } from "next/server";
import { query, withTransaction } from "@/lib/db";

const STATUSES = ["created", "assigned", "picked_up", "in_transit", "arrived_at_hub", "out_for_delivery", "delivered"];

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { shipmentId?: number; status?: string };
  const status = body.status && STATUSES.includes(body.status) ? body.status : null;
  if (!status) return NextResponse.json({ error: "Invalid status" }, { status: 400 });

  let shipmentId = body.shipmentId;
  if (!shipmentId) {
    const pick = await query<{ id: number }>("SELECT id FROM shipments ORDER BY id ASC LIMIT 1");
    shipmentId = pick.rows[0]?.id;
    if (!shipmentId) return NextResponse.json({ error: "No shipment to update" }, { status: 400 });
  }

  // This demo intentionally fires arbitrary status changes to show the audit
  // trigger; opt out of the business status state-machine for this tx only.
  await withTransaction(async (client) => {
    await client.query("SET LOCAL ldm.bypass_state_machine = 'on'");
    await client.query("UPDATE shipments SET status = $1 WHERE id = $2", [status, shipmentId]);
  });

  return NextResponse.json({ ok: true, shipmentId, status });
}
