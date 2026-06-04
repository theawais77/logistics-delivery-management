import type { PoolClient } from "pg";
import { getClient } from "./db";

export type SessionStep = {
  step: number;
  label: string;
  sql: string;
  status: "ok" | "error" | "pending";
  duration_ms: number;
  error?: string;
  result?: unknown;
  at: string;
};

export type Session = {
  id: string;
  pid: number;
  client: PoolClient;
  steps: SessionStep[];
  pendingOp?: {
    label: string;
    sql: string;
    startedAt: number;
    promise: Promise<unknown>;
  };
  closed: boolean;
  createdAt: number;
};

declare global {
  // eslint-disable-next-line no-var
  var concurrencySessions: Map<string, Session> | undefined;
}

function store() {
  if (!globalThis.concurrencySessions) {
    globalThis.concurrencySessions = new Map<string, Session>();
  }
  return globalThis.concurrencySessions;
}

export async function createSession(label: string): Promise<Session> {
  const client = await getClient();
  const pidRes = await client.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
  const pid = pidRes.rows[0].pid;
  await client.query("SET lock_timeout = '15s'");
  await client.query("SET application_name = $1", [`adbms_demo_${label}`]);
  // Concurrency playground sets arbitrary statuses; opt out of the
  // business status state-machine for this dedicated demo session.
  await client.query("SET ldm.bypass_state_machine = 'on'");
  const session: Session = {
    id: label,
    pid,
    client,
    steps: [],
    closed: false,
    createdAt: Date.now()
  };
  store().set(label, session);
  return session;
}

export function getSession(id: string) {
  return store().get(id);
}

export function listSessions() {
  return Array.from(store().values()).filter((s) => !s.closed);
}

export async function destroySession(id: string) {
  const s = store().get(id);
  if (!s) return;
  try {
    if (s.pendingOp) {
      // attempt to cancel by issuing a separate cancel
    }
    try {
      await s.client.query("ROLLBACK");
    } catch {
      // ignore
    }
    try {
      // Clear session GUCs (incl. ldm.bypass_state_machine) so the pooled
      // connection does not carry demo settings back into normal queries.
      await s.client.query("RESET ALL");
    } catch {
      // ignore
    }
  } finally {
    s.closed = true;
    s.client.release();
    store().delete(id);
  }
}

export async function runStep(
  session: Session,
  label: string,
  sql: string,
  params: unknown[] = [],
  opts: { fireAndPoll?: boolean } = {}
): Promise<SessionStep> {
  if (session.pendingOp) {
    throw new Error(`Session ${session.id} already has a pending operation: ${session.pendingOp.label}`);
  }

  const startedAt = Date.now();
  const stepIndex = session.steps.length + 1;

  if (opts.fireAndPoll) {
    const promise = session.client
      .query(sql, params)
      .then((r) => {
        const finished: SessionStep = {
          step: stepIndex,
          label,
          sql,
          status: "ok",
          duration_ms: Date.now() - startedAt,
          result: r.rows?.slice(0, 5) ?? [],
          at: new Date().toISOString()
        };
        session.steps.push(finished);
        session.pendingOp = undefined;
        return finished;
      })
      .catch((e) => {
        const finished: SessionStep = {
          step: stepIndex,
          label,
          sql,
          status: "error",
          duration_ms: Date.now() - startedAt,
          error: e instanceof Error ? e.message : String(e),
          at: new Date().toISOString()
        };
        session.steps.push(finished);
        session.pendingOp = undefined;
        return finished;
      });

    session.pendingOp = { label, sql, startedAt, promise };

    return {
      step: stepIndex,
      label,
      sql,
      status: "pending",
      duration_ms: 0,
      at: new Date().toISOString()
    };
  }

  try {
    const result = await session.client.query(sql, params);
    const step: SessionStep = {
      step: stepIndex,
      label,
      sql,
      status: "ok",
      duration_ms: Date.now() - startedAt,
      result: result.rows?.slice(0, 5) ?? [],
      at: new Date().toISOString()
    };
    session.steps.push(step);
    return step;
  } catch (e) {
    const step: SessionStep = {
      step: stepIndex,
      label,
      sql,
      status: "error",
      duration_ms: Date.now() - startedAt,
      error: e instanceof Error ? e.message : String(e),
      at: new Date().toISOString()
    };
    session.steps.push(step);
    return step;
  }
}
