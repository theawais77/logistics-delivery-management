import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

const ALLOWED_FIRST_WORD = /^(SELECT|WITH)\b/i;
const FORBIDDEN = /\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|GRANT|REVOKE|CREATE|COPY|VACUUM|REINDEX)\b/i;

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { sql: string };
  const sql = body.sql?.trim();
  if (!sql) return NextResponse.json({ error: "SQL required" }, { status: 400 });
  if (!ALLOWED_FIRST_WORD.test(sql)) {
    return NextResponse.json({ error: "Only SELECT / WITH queries are allowed." }, { status: 400 });
  }
  if (FORBIDDEN.test(sql)) {
    return NextResponse.json({ error: "Mutating keywords are not allowed." }, { status: 400 });
  }

  try {
    const result = await query<{ "QUERY PLAN": unknown }>(
      `EXPLAIN (ANALYZE, BUFFERS, VERBOSE, FORMAT JSON) ${sql}`
    );
    const plan = (result.rows[0]["QUERY PLAN"] as Array<Record<string, unknown>>)[0];
    return NextResponse.json({ plan });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "EXPLAIN failed" },
      { status: 500 }
    );
  }
}
