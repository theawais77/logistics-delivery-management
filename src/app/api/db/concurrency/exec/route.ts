import { NextRequest, NextResponse } from "next/server";
import { getSession, runStep } from "@/lib/concurrency";

type Op = "begin" | "lock" | "update" | "commit" | "rollback";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    label: "A" | "B";
    op: Op;
    shipmentId: number;
    newStatus?: string;
  };

  const session = getSession(body.label);
  if (!session) return NextResponse.json({ error: "Session not found" }, { status: 400 });

  switch (body.op) {
    case "begin": {
      const step = await runStep(session, "BEGIN", "BEGIN");
      return NextResponse.json({ step });
    }
    case "lock": {
      const step = await runStep(
        session,
        `SELECT ... FOR UPDATE on shipment #${body.shipmentId}`,
        "SELECT id, status FROM shipments WHERE id = $1 FOR UPDATE",
        [body.shipmentId],
        { fireAndPoll: true }
      );
      return NextResponse.json({ step });
    }
    case "update": {
      const step = await runStep(
        session,
        `UPDATE status -> ${body.newStatus ?? "in_transit"}`,
        "UPDATE shipments SET status = $1 WHERE id = $2",
        [body.newStatus ?? "in_transit", body.shipmentId]
      );
      return NextResponse.json({ step });
    }
    case "commit": {
      const step = await runStep(session, "COMMIT", "COMMIT");
      return NextResponse.json({ step });
    }
    case "rollback": {
      const step = await runStep(session, "ROLLBACK", "ROLLBACK");
      return NextResponse.json({ step });
    }
    default:
      return NextResponse.json({ error: "Unknown op" }, { status: 400 });
  }
}
