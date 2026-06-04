import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import { handleRouteError, jsonError } from "@/lib/http";
import { createTrackingNumber } from "@/lib/shipments";
import { shipmentSchema } from "@/lib/validators";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    const url = new URL(request.url);
    const search = url.searchParams.get("search")?.trim();
    const status = url.searchParams.get("status")?.trim();
    const values: unknown[] = [];
    const where: string[] = [];

    if (search) {
      values.push(`%${search}%`);
      where.push(`(s.tracking_number ILIKE $${values.length} OR s.receiver_name ILIKE $${values.length})`);
    }

    if (status) {
      values.push(status);
      where.push(`s.status = $${values.length}`);
    }

    // Role scoping: drivers see only shipments assigned to them; customers
    // see only their own. Staff/admin (and the assignment screens) see all.
    if (user?.role === "driver") {
      values.push(user.id);
      where.push(
        `s.id IN (
          SELECT da.shipment_id FROM delivery_assignments da
          JOIN drivers d ON d.id = da.driver_id
          WHERE d.user_id = $${values.length}
        )`
      );
    } else if (user?.role === "customer") {
      values.push(user.id);
      where.push(`s.customer_id = $${values.length}`);
    }

    const result = await query(
      `SELECT s.id, s.tracking_number, s.sender_name, s.receiver_name, s.receiver_address,
              s.status, s.service_type, s.weight_kg, s.expected_delivery_date, s.created_at,
              oh.name AS origin_hub, dh.name AS destination_hub,
              p.method AS payment_method, p.amount, p.status AS payment_status
       FROM shipments s
       JOIN hubs oh ON oh.id = s.origin_hub_id
       JOIN hubs dh ON dh.id = s.destination_hub_id
       LEFT JOIN payments p ON p.shipment_id = s.id
       ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
       ORDER BY s.created_at DESC
       LIMIT 100`,
      values
    );

    return NextResponse.json({ shipments: result.rows });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Login required.", 401);

    const input = shipmentSchema.parse(await request.json());
    const trackingNumber = createTrackingNumber();
    const daysToAdd = input.serviceType === "overnight" ? 1 : input.serviceType === "express" ? 2 : 5;

    const shipment = await withTransaction(async (client) => {
      const shipmentResult = await client.query(
        `INSERT INTO shipments (
          tracking_number, customer_id, sender_name, sender_phone, receiver_name, receiver_phone,
          receiver_address, origin_hub_id, destination_hub_id, weight_kg, service_type,
          expected_delivery_date
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_DATE + $12::int)
        RETURNING *`,
        [
          trackingNumber,
          user.id,
          input.senderName,
          input.senderPhone,
          input.receiverName,
          input.receiverPhone,
          input.receiverAddress,
          input.originHubId,
          input.destinationHubId,
          input.weightKg,
          input.serviceType,
          daysToAdd
        ]
      );

      const row = shipmentResult.rows[0];

      await client.query(
        `INSERT INTO payments (shipment_id, method, amount, status)
         VALUES ($1, $2, $3, $4)`,
        [row.id, input.paymentMethod, input.amount, input.paymentMethod === "prepaid" ? "collected" : "pending"]
      );

      await client.query(
        `INSERT INTO shipment_events (shipment_id, status, location, notes)
         SELECT $1, 'created', h.name, 'Shipment created with atomic transaction'
         FROM hubs h
         WHERE h.id = $2`,
        [row.id, input.originHubId]
      );

      return row;
    });

    return NextResponse.json({ shipment }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
