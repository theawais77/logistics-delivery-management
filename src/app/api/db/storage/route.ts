import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

const SAFE_TABLES = new Set([
  "users",
  "hubs",
  "drivers",
  "vehicles",
  "shipments",
  "shipment_events",
  "delivery_assignments",
  "payments",
  "audit_logs",
  "driver_locations"
]);

export async function GET() {
  const tables = await query<{
    relname: string;
    n_live_tup: number;
    n_dead_tup: number;
    last_vacuum: string | null;
    last_autovacuum: string | null;
    last_analyze: string | null;
    last_autoanalyze: string | null;
    total_bytes: number;
    heap_bytes: number;
    index_bytes: number;
    toast_bytes: number;
    total_pretty: string;
    heap_pretty: string;
    index_pretty: string;
    toast_pretty: string;
    page_count: number;
  }>(
    `SELECT s.relname,
            s.n_live_tup,
            s.n_dead_tup,
            s.last_vacuum,
            s.last_autovacuum,
            s.last_analyze,
            s.last_autoanalyze,
            pg_total_relation_size(c.oid)::bigint AS total_bytes,
            pg_relation_size(c.oid)::bigint AS heap_bytes,
            COALESCE(pg_indexes_size(c.oid), 0)::bigint AS index_bytes,
            COALESCE(pg_total_relation_size(c.reltoastrelid), 0)::bigint AS toast_bytes,
            pg_size_pretty(pg_total_relation_size(c.oid)) AS total_pretty,
            pg_size_pretty(pg_relation_size(c.oid)) AS heap_pretty,
            pg_size_pretty(COALESCE(pg_indexes_size(c.oid), 0)) AS index_pretty,
            pg_size_pretty(COALESCE(pg_total_relation_size(c.reltoastrelid), 0)) AS toast_pretty,
            (pg_relation_size(c.oid) / 8192)::int AS page_count
       FROM pg_stat_user_tables s
       JOIN pg_class c ON c.relname = s.relname
       JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
      ORDER BY pg_total_relation_size(c.oid) DESC`
  );

  return NextResponse.json({ tables: tables.rows });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { action: "vacuum" | "analyze" | "vacuum_full"; table: string };
  if (!SAFE_TABLES.has(body.table)) {
    return NextResponse.json({ error: "Unknown table" }, { status: 400 });
  }
  const started = Date.now();
  try {
    if (body.action === "vacuum") {
      await query(`VACUUM (ANALYZE) ${body.table}`);
    } else if (body.action === "vacuum_full") {
      await query(`VACUUM FULL ${body.table}`);
    } else {
      await query(`ANALYZE ${body.table}`);
    }
    return NextResponse.json({ ok: true, ms: Date.now() - started });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "VACUUM failed" },
      { status: 500 }
    );
  }
}
