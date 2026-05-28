import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  const triggers = await query<{
    trigger_name: string;
    event_manipulation: string;
    event_object_table: string;
    action_timing: string;
    action_statement: string;
  }>(
    `SELECT trigger_name, event_manipulation, event_object_table, action_timing, action_statement
       FROM information_schema.triggers
      WHERE trigger_schema = 'public'
      ORDER BY event_object_table, trigger_name`
  );

  const functions = await query<{ proname: string; src: string }>(
    `SELECT p.proname, pg_get_functiondef(p.oid) AS src
       FROM pg_proc p
       JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public'
        AND p.prokind = 'f'
      ORDER BY p.proname`
  );

  const audit = await query<{
    id: number;
    table_name: string;
    record_id: number;
    action: string;
    old_data: unknown;
    new_data: unknown;
    changed_at: string;
  }>(
    `SELECT id, table_name, record_id, action, old_data, new_data, changed_at
       FROM audit_logs
       ORDER BY changed_at DESC
       LIMIT 50`
  );

  return NextResponse.json({
    triggers: triggers.rows,
    functions: functions.rows,
    audit: audit.rows
  });
}
