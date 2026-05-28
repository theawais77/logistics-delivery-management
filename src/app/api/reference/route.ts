import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { handleRouteError } from "@/lib/http";

export async function GET() {
  try {
    const [hubs, drivers, vehicles] = await Promise.all([
      query("SELECT id, name, city FROM hubs ORDER BY name"),
      query(
        `SELECT d.id, u.full_name, d.phone, d.is_available, h.name AS home_hub
         FROM drivers d
         JOIN users u ON u.id = d.user_id
         JOIN hubs h ON h.id = d.home_hub_id
         ORDER BY u.full_name`
      ),
      query(
        `SELECT v.id, v.registration_number, v.vehicle_type, v.capacity_kg, v.is_available, h.name AS current_hub
         FROM vehicles v
         JOIN hubs h ON h.id = v.current_hub_id
         ORDER BY v.registration_number`
      )
    ]);

    return NextResponse.json({
      hubs: hubs.rows,
      drivers: drivers.rows,
      vehicles: vehicles.rows
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
