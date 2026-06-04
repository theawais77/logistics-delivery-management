import { NextRequest, NextResponse } from "next/server";
import { getClient, query } from "@/lib/db";

type IndexDemo = {
  id: string;
  label: string;
  description: string;
  indexName: string;
  createSql: string;
  testSql: string;
  testParams?: unknown[];
};

const DEMOS: IndexDemo[] = [
  {
    id: "status_created_at",
    label: "Status + created_at composite",
    description:
      "List most-recent in-transit shipments. Without the composite index the planner must sort the full filtered set.",
    indexName: "idx_shipments_status_created_at",
    createSql:
      "CREATE INDEX IF NOT EXISTS idx_shipments_status_created_at ON shipments(status, created_at DESC)",
    testSql:
      "SELECT id, tracking_number FROM shipments WHERE status = 'in_transit' ORDER BY created_at DESC LIMIT 50"
  },
  {
    id: "destination_status",
    label: "(destination_hub_id, status) composite",
    description: "Hub workload - active shipments arriving at hub #2. Composite avoids re-scanning unrelated hubs.",
    indexName: "idx_shipments_destination_status",
    createSql:
      "CREATE INDEX IF NOT EXISTS idx_shipments_destination_status ON shipments(destination_hub_id, status)",
    testSql:
      "SELECT id, tracking_number FROM shipments WHERE destination_hub_id = 2 AND status IN ('created','assigned','in_transit','delayed')"
  },
  {
    id: "events_shipment_time",
    label: "Tracking history (shipment_id, event_time DESC)",
    description: "Per-shipment event timeline. Index turns sort-on-disk into index-ordered scan.",
    indexName: "idx_shipment_events_shipment_time",
    createSql:
      "CREATE INDEX IF NOT EXISTS idx_shipment_events_shipment_time ON shipment_events(shipment_id, event_time DESC)",
    testSql:
      "SELECT id, status, event_time FROM shipment_events WHERE shipment_id = 1 ORDER BY event_time DESC"
  },
  {
    id: "tracking_number",
    label: "Tracking number unique lookup",
    description: "Customer entering a tracking number. Without the unique index it's a full sequential scan.",
    indexName: "idx_shipments_tracking_number",
    createSql:
      "CREATE UNIQUE INDEX IF NOT EXISTS idx_shipments_tracking_number ON shipments(tracking_number)",
    testSql: "SELECT id, status FROM shipments WHERE tracking_number = 'LDM-DEMO-1001'"
  }
];

export async function GET() {
  const stats = await query<{ indexrelname: string; idx_scan: number; idx_tup_read: number; idx_tup_fetch: number }>(
    `SELECT indexrelname, idx_scan, idx_tup_read, idx_tup_fetch
       FROM pg_stat_user_indexes
       WHERE schemaname = 'public'`
  );
  const sizes = await query<{ indexname: string; pretty: string; bytes: number }>(
    `SELECT i.indexname,
            pg_size_pretty(pg_relation_size(c.oid)) AS pretty,
            pg_relation_size(c.oid)::bigint AS bytes
       FROM pg_indexes i
       JOIN pg_class c ON c.relname = i.indexname
      WHERE i.schemaname = 'public'`
  );
  const shipmentCount = await query<{ count: number }>("SELECT COUNT(*)::int AS count FROM shipments");
  return NextResponse.json({
    demos: DEMOS,
    stats: stats.rows,
    sizes: sizes.rows,
    shipmentCount: shipmentCount.rows[0].count
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { demoId: string };
  const demo = DEMOS.find((d) => d.id === body.demoId);
  if (!demo) return NextResponse.json({ error: "Unknown demo" }, { status: 400 });

  const client = await getClient();
  try {
    // Drop index
    await client.query(`DROP INDEX IF EXISTS ${demo.indexName}`);

    // Run with no index
    const explainNoIdx = await client.query<{ "QUERY PLAN": unknown }>(
      `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${demo.testSql}`,
      demo.testParams ?? []
    );
    const planNoIdx = explainNoIdx.rows[0]["QUERY PLAN"] as Array<Record<string, unknown>>;

    // Create index
    await client.query(demo.createSql);
    // ANALYZE so planner uses fresh stats
    const tableName = demo.indexName.startsWith("idx_shipments")
      ? "shipments"
      : demo.indexName.includes("events")
        ? "shipment_events"
        : "shipments";
    await client.query(`ANALYZE ${tableName}`);

    // Run with index
    const explainIdx = await client.query<{ "QUERY PLAN": unknown }>(
      `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${demo.testSql}`,
      demo.testParams ?? []
    );
    const planIdx = explainIdx.rows[0]["QUERY PLAN"] as Array<Record<string, unknown>>;

    return NextResponse.json({
      demo,
      before: planNoIdx[0],
      after: planIdx[0]
    });
  } finally {
    client.release();
  }
}
