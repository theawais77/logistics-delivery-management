import { NextResponse } from "next/server";
import { query } from "@/lib/db";

type ColumnRow = {
  table_name: string;
  column_name: string;
  data_type: string;
  is_nullable: string;
  column_default: string | null;
};

type FkRow = {
  table_name: string;
  column_name: string;
  foreign_table_name: string;
  foreign_column_name: string;
  constraint_name: string;
};

type IndexRow = {
  table_name: string;
  index_name: string;
  is_unique: boolean;
  is_primary: boolean;
  index_def: string;
};

type CheckRow = {
  table_name: string;
  constraint_name: string;
  check_clause: string;
};

const NORMALIZATION_NOTES: Record<string, string> = {
  users: "Atomic columns, single PK. Authentication concern isolated from operational role tables (drivers).",
  hubs: "Reference table for branch locations. UNIQUE(name) prevents duplicates.",
  drivers: "Separated from users to keep authentication independent from logistics state (is_available, home_hub_id). 1:1 with users via UNIQUE(user_id).",
  vehicles: "Independent entity; FK to current_hub_id avoids repeating hub data on each vehicle row.",
  shipments: "Core fact table. Status enum + check constraint enforces 3NF (no derived data stored).",
  shipment_events: "Resolves repeating tracking history out of shipments (1NF). Normalized one-to-many.",
  delivery_assignments: "Junction between shipment, driver and vehicle. UNIQUE(shipment_id) enforces 1:1 assignment.",
  payments: "1:1 with shipment but separated so payment lifecycle (pending -> collected) is independent.",
  audit_logs: "Append-only history written by triggers. JSONB diff avoids needing one column per audited field.",
  driver_locations: "Time-series of driver GPS heartbeats. Separated from drivers to keep current state row small and indexable on (driver_id, recorded_at DESC)."
};

export async function GET() {
  const tablesResult = await query<{ table_name: string }>(
    `SELECT table_name
       FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
      ORDER BY table_name`
  );

  const columnsResult = await query<ColumnRow>(
    `SELECT table_name, column_name, data_type, is_nullable, column_default
       FROM information_schema.columns
      WHERE table_schema = 'public'
      ORDER BY table_name, ordinal_position`
  );

  const fksResult = await query<FkRow>(
    `SELECT tc.table_name,
            kcu.column_name,
            ccu.table_name AS foreign_table_name,
            ccu.column_name AS foreign_column_name,
            tc.constraint_name
       FROM information_schema.table_constraints tc
       JOIN information_schema.key_column_usage kcu
         ON kcu.constraint_name = tc.constraint_name
        AND kcu.table_schema = tc.table_schema
       JOIN information_schema.constraint_column_usage ccu
         ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'`
  );

  const indexesResult = await query<IndexRow>(
    `SELECT t.relname AS table_name,
            i.relname AS index_name,
            ix.indisunique AS is_unique,
            ix.indisprimary AS is_primary,
            pg_get_indexdef(ix.indexrelid) AS index_def
       FROM pg_class t
       JOIN pg_index ix ON ix.indrelid = t.oid
       JOIN pg_class i ON i.oid = ix.indexrelid
       JOIN pg_namespace n ON n.oid = t.relnamespace
      WHERE n.nspname = 'public'
        AND t.relkind = 'r'
      ORDER BY t.relname, i.relname`
  );

  const checksResult = await query<CheckRow>(
    `SELECT cc.table_name, cc.constraint_name, ck.check_clause
       FROM information_schema.constraint_column_usage cc
       JOIN information_schema.check_constraints ck
         ON ck.constraint_name = cc.constraint_name
      WHERE cc.table_schema = 'public'
        AND ck.check_clause NOT LIKE '%IS NOT NULL%'
      ORDER BY cc.table_name`
  );

  const tables = tablesResult.rows.map((row) => {
    const columns = columnsResult.rows.filter((c) => c.table_name === row.table_name);
    const fks = fksResult.rows.filter((f) => f.table_name === row.table_name);
    const indexes = indexesResult.rows.filter((i) => i.table_name === row.table_name);
    const checks = checksResult.rows.filter((c) => c.table_name === row.table_name);
    return {
      name: row.table_name,
      columns,
      fks,
      indexes,
      checks,
      normalization: NORMALIZATION_NOTES[row.table_name] ?? null
    };
  });

  return NextResponse.json({ tables });
}
