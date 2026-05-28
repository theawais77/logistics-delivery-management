import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { handleRouteError } from "@/lib/http";

export async function GET() {
  try {
    const result = await query(
      `SELECT
        COUNT(*)::int AS total_shipments,
        COUNT(*) FILTER (WHERE status NOT IN ('delivered', 'cancelled'))::int AS active_shipments,
        COUNT(*) FILTER (WHERE status = 'delivered')::int AS delivered_shipments,
        COUNT(*) FILTER (
          WHERE status NOT IN ('delivered', 'cancelled')
          AND expected_delivery_date < CURRENT_DATE
        )::int AS delayed_shipments
       FROM shipments`
    );
    return NextResponse.json(result.rows[0]);
  } catch (error) {
    return handleRouteError(error);
  }
}
