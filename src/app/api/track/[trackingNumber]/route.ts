import { NextResponse } from "next/server";
import { query } from "@/lib/db";

type Params = { params: Promise<{ trackingNumber: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { trackingNumber } = await params;

  const shipmentRes = await query<{
    id: number;
    tracking_number: string;
    status: string;
    sender_name: string;
    receiver_name: string;
    receiver_address: string;
    receiver_latitude: string | null;
    receiver_longitude: string | null;
    origin_hub: string;
    origin_lat: string | null;
    origin_lng: string | null;
    destination_hub: string;
    dest_lat: string | null;
    dest_lng: string | null;
    expected_delivery_date: string;
    driver_name: string | null;
    driver_id: number | null;
  }>(
    `SELECT s.id, s.tracking_number, s.status,
            s.sender_name, s.receiver_name, s.receiver_address,
            s.receiver_latitude, s.receiver_longitude,
            oh.name AS origin_hub, oh.latitude AS origin_lat, oh.longitude AS origin_lng,
            dh.name AS destination_hub, dh.latitude AS dest_lat, dh.longitude AS dest_lng,
            s.expected_delivery_date,
            u.full_name AS driver_name,
            d.id AS driver_id
       FROM shipments s
       JOIN hubs oh ON oh.id = s.origin_hub_id
       JOIN hubs dh ON dh.id = s.destination_hub_id
  LEFT JOIN delivery_assignments da ON da.shipment_id = s.id
  LEFT JOIN drivers d ON d.id = da.driver_id
  LEFT JOIN users u ON u.id = d.user_id
      WHERE s.tracking_number = $1`,
    [trackingNumber]
  );

  const shipment = shipmentRes.rows[0];
  if (!shipment) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const events = await query<{
    id: number;
    status: string;
    location: string;
    notes: string | null;
    event_time: string;
  }>(
    `SELECT id, status, location, notes, event_time
       FROM shipment_events
      WHERE shipment_id = $1
      ORDER BY event_time ASC`,
    [shipment.id]
  );

  const path = await query<{ latitude: string; longitude: string; recorded_at: string; speed_kmh: string | null }>(
    `SELECT latitude, longitude, recorded_at, speed_kmh
       FROM driver_locations
      WHERE shipment_id = $1
      ORDER BY recorded_at ASC`,
    [shipment.id]
  );

  return NextResponse.json({
    shipment,
    events: events.rows,
    path: path.rows.map((p) => ({
      lat: Number(p.latitude),
      lng: Number(p.longitude),
      recordedAt: p.recorded_at,
      speedKmh: p.speed_kmh ? Number(p.speed_kmh) : null
    }))
  });
}
