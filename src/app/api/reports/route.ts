import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { handleRouteError } from "@/lib/http";

export async function GET() {
  try {
    const [
      activeByHub,
      delayedShipments,
      driverPerformance,
      paymentSummary,
      statusDistribution
    ] = await Promise.all([
      query(
        `SELECT h.name, h.city, COUNT(*)::int AS active_shipments
         FROM shipments s
         JOIN hubs h ON h.id = s.destination_hub_id
         WHERE s.status NOT IN ('delivered', 'cancelled')
         GROUP BY h.id, h.name, h.city
         ORDER BY active_shipments DESC`
      ),
      query(
        `SELECT tracking_number, receiver_name, status, expected_delivery_date
         FROM shipments
         WHERE status NOT IN ('delivered', 'cancelled')
           AND expected_delivery_date < CURRENT_DATE
         ORDER BY expected_delivery_date`
      ),
      query(
        `SELECT u.full_name AS driver_name,
                COUNT(da.id)::int AS assigned_shipments,
                COUNT(*) FILTER (WHERE s.status = 'delivered')::int AS delivered_shipments
         FROM delivery_assignments da
         JOIN drivers d ON d.id = da.driver_id
         JOIN users u ON u.id = d.user_id
         JOIN shipments s ON s.id = da.shipment_id
         GROUP BY u.full_name
         ORDER BY delivered_shipments DESC, assigned_shipments DESC`
      ),
      query(
        `SELECT method, status, COUNT(*)::int AS total_payments, COALESCE(SUM(amount), 0)::numeric AS total_amount
         FROM payments
         GROUP BY method, status
         ORDER BY method, status`
      ),
      query(
        `SELECT status, COUNT(*)::int AS total
         FROM shipments
         GROUP BY status
         ORDER BY total DESC`
      )
    ]);

    return NextResponse.json({
      activeByHub: activeByHub.rows,
      delayedShipments: delayedShipments.rows,
      driverPerformance: driverPerformance.rows,
      paymentSummary: paymentSummary.rows,
      statusDistribution: statusDistribution.rows
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
