import { NextRequest, NextResponse } from "next/server";
import { getClient } from "@/lib/db";
import { createTrackingNumber } from "@/lib/shipments";

type Step = {
  step: number;
  label: string;
  sql: string;
  status: "ok" | "error" | "rolled_back";
  duration_ms: number;
  rowCount?: number;
  result?: unknown;
  error?: string;
};

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    forceFail?: "payment" | "event" | null;
  };
  const forceFail = body.forceFail ?? null;

  const client = await getClient();
  const steps: Step[] = [];
  const tracking = createTrackingNumber();
  let committed = false;
  let rolledBack = false;

  const run = async (
    label: string,
    sql: string,
    params: unknown[] = []
  ) => {
    const started = Date.now();
    try {
      const result = await client.query(sql, params);
      steps.push({
        step: steps.length + 1,
        label,
        sql,
        status: "ok",
        duration_ms: Date.now() - started,
        rowCount: result.rowCount ?? 0,
        result: result.rows?.slice(0, 3) ?? []
      });
      return result;
    } catch (err) {
      steps.push({
        step: steps.length + 1,
        label,
        sql,
        status: "error",
        duration_ms: Date.now() - started,
        error: err instanceof Error ? err.message : String(err)
      });
      throw err;
    }
  };

  try {
    await run("BEGIN transaction", "BEGIN");

    const hubRes = await run(
      "Look up sample origin + destination hubs",
      `SELECT
         (SELECT id FROM hubs ORDER BY id ASC LIMIT 1) AS origin_id,
         (SELECT id FROM hubs ORDER BY id ASC OFFSET 1 LIMIT 1) AS dest_id`
    );
    const { origin_id: origin, dest_id: dest } = hubRes.rows[0] as {
      origin_id: number;
      dest_id: number;
    };
    if (!origin || !dest) throw new Error("Need at least 2 hubs seeded.");

    const shipmentRes = await run(
      "INSERT shipment row",
      `INSERT INTO shipments(
         tracking_number, sender_name, sender_phone,
         receiver_name, receiver_phone, receiver_address,
         origin_hub_id, destination_hub_id,
         weight_kg, service_type, expected_delivery_date
       ) VALUES (
         $1, 'ACID Demo Sender', '+92-300-0000000',
         'ACID Demo Receiver', '+92-321-0000000', 'Demo address',
         $2, $3, 2.5, 'standard', CURRENT_DATE + 2
       )
       RETURNING id`,
      [tracking, origin, dest]
    );
    const shipmentId = (shipmentRes.rows[0] as { id: number }).id;

    if (forceFail === "payment") {
      await run(
        "INSERT payment (forced failure: amount = -1 violates CHECK)",
        `INSERT INTO payments(shipment_id, method, amount, status)
         VALUES ($1, 'cod', -1, 'pending')`,
        [shipmentId]
      );
    } else {
      await run(
        "INSERT payment row (1:1 with shipment)",
        `INSERT INTO payments(shipment_id, method, amount, status)
         VALUES ($1, 'cod', 1500, 'pending')`,
        [shipmentId]
      );
    }

    if (forceFail === "event") {
      await run(
        "INSERT initial event (forced failure: invalid status enum)",
        `INSERT INTO shipment_events(shipment_id, status, location, notes)
         VALUES ($1, 'NOT_A_REAL_STATUS', 'Origin hub', 'Demo')`,
        [shipmentId]
      );
    } else {
      await run(
        "INSERT initial tracking event",
        `INSERT INTO shipment_events(shipment_id, status, location, notes)
         VALUES ($1, 'created', 'Origin hub', 'ACID demo')`,
        [shipmentId]
      );
    }

    await run("COMMIT transaction", "COMMIT");
    committed = true;
  } catch {
    try {
      const started = Date.now();
      await client.query("ROLLBACK");
      steps.push({
        step: steps.length + 1,
        label: "ROLLBACK (atomicity preserved - partial work discarded)",
        sql: "ROLLBACK",
        status: "rolled_back",
        duration_ms: Date.now() - started
      });
      rolledBack = true;
    } catch {
      // ignore
    }
  } finally {
    client.release();
  }

  return NextResponse.json({
    trackingNumber: tracking,
    committed,
    rolledBack,
    steps
  });
}
