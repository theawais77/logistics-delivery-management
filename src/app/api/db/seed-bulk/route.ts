import { NextRequest, NextResponse } from "next/server";
import { getClient } from "@/lib/db";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { count?: number };
  const target = Math.min(Math.max(body.count ?? 10_000, 100), 50_000);

  const client = await getClient();
  try {
    const cur = await client.query<{ count: number }>("SELECT COUNT(*)::int AS count FROM shipments");
    const existing = cur.rows[0].count;
    if (existing >= target) {
      return NextResponse.json({ inserted: 0, existing, message: "Already at or above target" });
    }
    const toInsert = target - existing;

    await client.query("BEGIN");
    await client.query(
      `INSERT INTO shipments(
         tracking_number, sender_name, sender_phone,
         receiver_name, receiver_phone, receiver_address,
         origin_hub_id, destination_hub_id,
         weight_kg, service_type, status,
         expected_delivery_date, created_at
       )
       SELECT
         'LDM-BULK-' || lpad(gs::text, 8, '0'),
         'Bulk Sender ' || gs,
         '+92-300-' || lpad((gs % 9999999)::text, 7, '0'),
         'Bulk Receiver ' || gs,
         '+92-321-' || lpad((gs % 9999999)::text, 7, '0'),
         'Bulk address ' || gs,
         o.id,
         d.id,
         (random() * 20 + 0.5)::numeric(10,2),
         (ARRAY['standard','express','overnight'])[1 + (gs % 3)],
         (ARRAY['created','assigned','picked_up','in_transit','arrived_at_hub','out_for_delivery','delivered','delayed'])[1 + (gs % 8)],
         CURRENT_DATE + ((gs % 10) - 3),
         NOW() - ((gs % 60) || ' days')::interval
       FROM generate_series(1, $1) AS gs
       JOIN LATERAL (SELECT id FROM hubs ORDER BY ((gs + hubs.id) % 7) LIMIT 1) o ON true
       JOIN LATERAL (SELECT id FROM hubs WHERE id <> o.id ORDER BY ((gs + hubs.id) % 5) LIMIT 1) d ON true
       ON CONFLICT (tracking_number) DO NOTHING`,
      [toInsert]
    );

    await client.query(
      `INSERT INTO shipment_events(shipment_id, status, location, notes, event_time)
       SELECT s.id, s.status, 'Auto-seed', 'Bulk event', s.created_at + interval '1 hour'
         FROM shipments s
         LEFT JOIN shipment_events e ON e.shipment_id = s.id
         WHERE s.tracking_number LIKE 'LDM-BULK-%' AND e.id IS NULL`
    );

    await client.query("ANALYZE shipments");
    await client.query("ANALYZE shipment_events");
    await client.query("COMMIT");

    const after = await client.query<{ count: number }>("SELECT COUNT(*)::int AS count FROM shipments");
    return NextResponse.json({
      inserted: after.rows[0].count - existing,
      total: after.rows[0].count
    });
  } catch (e) {
    await client.query("ROLLBACK").catch(() => undefined);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Seed failed" },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
