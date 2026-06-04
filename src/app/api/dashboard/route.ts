import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { handleRouteError } from "@/lib/http";

export async function GET() {
  try {
    const user = await getCurrentUser();
    const values: unknown[] = [];
    let scope = "";

    // Scope counts to the signed-in role: drivers see their own deliveries,
    // customers their own shipments, staff/admin the whole operation.
    if (user?.role === "driver") {
      values.push(user.id);
      scope = `WHERE id IN (
        SELECT da.shipment_id FROM delivery_assignments da
        JOIN drivers d ON d.id = da.driver_id
        WHERE d.user_id = $1
      )`;
    } else if (user?.role === "customer") {
      values.push(user.id);
      scope = `WHERE customer_id = $1`;
    }

    const result = await query(
      `SELECT
        COUNT(*)::int AS total_shipments,
        COUNT(*) FILTER (WHERE status NOT IN ('delivered', 'cancelled'))::int AS active_shipments,
        COUNT(*) FILTER (WHERE status = 'delivered')::int AS delivered_shipments,
        COUNT(*) FILTER (
          WHERE status NOT IN ('delivered', 'cancelled')
          AND expected_delivery_date < CURRENT_DATE
        )::int AS delayed_shipments
       FROM shipments
       ${scope}`,
      values
    );
    return NextResponse.json(result.rows[0]);
  } catch (error) {
    return handleRouteError(error);
  }
}
