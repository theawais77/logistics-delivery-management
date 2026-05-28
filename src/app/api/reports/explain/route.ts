import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { handleRouteError } from "@/lib/http";

export async function GET() {
  try {
    const result = await query<{ "QUERY PLAN": string }>(
      `EXPLAIN ANALYZE
       SELECT s.id, s.tracking_number, s.status, h.name AS destination_hub
       FROM shipments s
       JOIN hubs h ON h.id = s.destination_hub_id
       WHERE s.status IN ('created', 'assigned', 'in_transit', 'delayed')
       ORDER BY s.created_at DESC`
    );

    return NextResponse.json({
      plan: result.rows.map((row) => row["QUERY PLAN"])
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
