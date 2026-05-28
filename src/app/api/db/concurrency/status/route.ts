import { NextResponse } from "next/server";
import { listSessions } from "@/lib/concurrency";
import { query } from "@/lib/db";

export async function GET() {
  const sessions = listSessions();
  if (sessions.length === 0) {
    return NextResponse.json({ sessions: [], locks: [], activity: [], waits: [] });
  }
  const pids = sessions.map((s) => s.pid);

  const activity = await query<{
    pid: number;
    state: string;
    wait_event_type: string | null;
    wait_event: string | null;
    query: string;
    xact_age_seconds: number | null;
  }>(
    `SELECT pid, state, wait_event_type, wait_event, query,
            EXTRACT(EPOCH FROM (now() - xact_start))::int AS xact_age_seconds
       FROM pg_stat_activity
      WHERE pid = ANY($1::int[])`,
    [pids]
  );

  const locks = await query<{
    pid: number;
    locktype: string;
    relation: string | null;
    mode: string;
    granted: boolean;
    transactionid: string | null;
  }>(
    `SELECT l.pid,
            l.locktype,
            CASE WHEN l.relation IS NOT NULL THEN c.relname ELSE NULL END AS relation,
            l.mode,
            l.granted,
            l.transactionid::text
       FROM pg_locks l
       LEFT JOIN pg_class c ON c.oid = l.relation
      WHERE l.pid = ANY($1::int[])
        AND l.locktype IN ('relation', 'transactionid', 'tuple')
      ORDER BY l.granted DESC`,
    [pids]
  );

  const waits = await query<{
    waiting_pid: number;
    blocking_pid: number;
  }>(
    `SELECT blocked_activity.pid AS waiting_pid,
            blocking_activity.pid AS blocking_pid
       FROM pg_stat_activity blocked_activity
       JOIN pg_stat_activity blocking_activity
         ON blocking_activity.pid = ANY(pg_blocking_pids(blocked_activity.pid))
      WHERE blocked_activity.pid = ANY($1::int[])`,
    [pids]
  );

  return NextResponse.json({
    sessions: sessions.map((s) => ({
      id: s.id,
      pid: s.pid,
      pending: s.pendingOp
        ? { label: s.pendingOp.label, sql: s.pendingOp.sql, waitingMs: Date.now() - s.pendingOp.startedAt }
        : null,
      steps: s.steps.slice(-20)
    })),
    activity: activity.rows,
    locks: locks.rows,
    waits: waits.rows
  });
}
