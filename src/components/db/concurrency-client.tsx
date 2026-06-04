"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Step = {
  step: number;
  label: string;
  sql: string;
  status: "ok" | "error" | "pending";
  duration_ms: number;
  error?: string;
  at: string;
};

type SessionState = {
  id: "A" | "B";
  pid: number;
  pending: { label: string; sql: string; waitingMs: number } | null;
  steps: Step[];
};

type StatusResponse = {
  sessions: SessionState[];
  activity: {
    pid: number;
    state: string;
    wait_event_type: string | null;
    wait_event: string | null;
    query: string;
    xact_age_seconds: number | null;
  }[];
  locks: {
    pid: number;
    locktype: string;
    relation: string | null;
    mode: string;
    granted: boolean;
    transactionid: string | null;
  }[];
  waits: { waiting_pid: number; blocking_pid: number }[];
};

const STEP_COLOR: Record<Step["status"], string> = {
  ok: "border-l-accent bg-emerald-50",
  error: "border-l-danger bg-red-50",
  pending: "border-l-warn bg-amber-50 animate-pulse"
};

export function ConcurrencyClient() {
  const [shipments, setShipments] = useState<{ id: number; tracking_number: string; status: string }[]>([]);
  const [shipmentId, setShipmentId] = useState<number | null>(null);
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [err, setErr] = useState("");

  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/db/concurrency/status");
      const body = (await r.json()) as StatusResponse;
      setStatus(body);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Status fetch failed");
    }
  }, []);

  useEffect(() => {
    fetch("/api/db/concurrency/shipments")
      .then((r) => r.json())
      .then((b) => {
        setShipments(b.shipments);
        if (b.shipments[0]) setShipmentId(b.shipments[0].id);
      });
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 1000);
    return () => clearInterval(t);
  }, [refresh]);

  const startSession = async (label: "A" | "B") => {
    setErr("");
    await fetch("/api/db/concurrency/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label })
    });
    refresh();
  };

  const closeSession = async (label: "A" | "B") => {
    await fetch(`/api/db/concurrency/session?label=${label}`, { method: "DELETE" });
    refresh();
  };

  const exec = async (label: "A" | "B", op: string, newStatus?: string) => {
    if (!shipmentId) return;
    await fetch("/api/db/concurrency/exec", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label, op, shipmentId, newStatus })
    });
    refresh();
  };

  const sessions = useMemo(() => {
    const a = status?.sessions.find((s) => s.id === "A") ?? null;
    const b = status?.sessions.find((s) => s.id === "B") ?? null;
    return { a, b };
  }, [status]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-panel p-3">
        <label className="flex flex-col text-xs font-bold text-muted">
          Target shipment
          <select
            className="mt-1 rounded border border-line p-2 text-sm text-ink"
            value={shipmentId ?? ""}
            onChange={(e) => setShipmentId(Number(e.target.value))}
          >
            {shipments.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.id} - {s.tracking_number} ({s.status})
              </option>
            ))}
          </select>
        </label>
        <button onClick={refresh} className="rounded bg-slate-100 px-3 py-2 text-sm font-bold text-ink">
          Refresh now
        </button>
      </div>

      {err && <p className="rounded bg-red-50 p-2 text-sm text-danger">{err}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        {(["A", "B"] as const).map((label) => {
          const s = label === "A" ? sessions.a : sessions.b;
          return (
            <SessionPanel
              key={label}
              label={label}
              session={s}
              onStart={() => startSession(label)}
              onClose={() => closeSession(label)}
              onExec={(op, ns) => exec(label, op, ns)}
            />
          );
        })}
      </div>

      <LockPanel status={status} />
    </div>
  );
}

function SessionPanel({
  label,
  session,
  onStart,
  onClose,
  onExec
}: {
  label: "A" | "B";
  session: SessionState | null;
  onStart: () => void;
  onClose: () => void;
  onExec: (op: string, newStatus?: string) => void;
}) {
  return (
    <div className="rounded-lg border-2 border-line bg-panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-lg font-extrabold text-accent-strong">Session {label}</h3>
        <div className="flex gap-2 text-xs">
          {session ? (
            <>
              <span className="rounded bg-emerald-100 px-2 py-1 font-bold text-accent-strong">PID {session.pid}</span>
              <button onClick={onClose} className="rounded bg-red-100 px-2 py-1 font-bold text-danger">
                End
              </button>
            </>
          ) : (
            <button onClick={onStart} className="rounded bg-accent px-3 py-1 font-bold text-white">
              Start session {label}
            </button>
          )}
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        <button
          disabled={!session}
          onClick={() => onExec("begin")}
          className="rounded bg-slate-200 px-2 py-1 text-xs font-bold text-ink disabled:opacity-50"
        >
          BEGIN
        </button>
        <button
          disabled={!session}
          onClick={() => onExec("lock")}
          className="rounded bg-amber-200 px-2 py-1 text-xs font-bold text-warn disabled:opacity-50"
        >
          SELECT ... FOR UPDATE
        </button>
        <button
          disabled={!session}
          onClick={() => onExec("update", "in_transit")}
          className="rounded bg-blue-200 px-2 py-1 text-xs font-bold text-blue-800 disabled:opacity-50"
        >
          UPDATE status to in_transit
        </button>
        <button
          disabled={!session}
          onClick={() => onExec("commit")}
          className="rounded bg-emerald-200 px-2 py-1 text-xs font-bold text-accent-strong disabled:opacity-50"
        >
          COMMIT
        </button>
        <button
          disabled={!session}
          onClick={() => onExec("rollback")}
          className="rounded bg-red-200 px-2 py-1 text-xs font-bold text-danger disabled:opacity-50"
        >
          ROLLBACK
        </button>
      </div>

      {session?.pending && (
        <div className="mb-2 rounded border-l-4 border-warn bg-amber-50 p-2 text-xs">
          <strong>Waiting:</strong> {session.pending.label} - {session.pending.waitingMs} ms
        </div>
      )}

      <ol className="flex max-h-[320px] flex-col gap-1 overflow-auto">
        {session?.steps.length ? (
          session.steps.map((s) => (
            <li
              key={`${s.step}-${s.at}`}
              className={`rounded border-l-4 p-2 text-[11px] ${STEP_COLOR[s.status]}`}
            >
              <div className="flex justify-between gap-2">
                <span className="font-bold">
                  {s.step}. {s.label}
                </span>
                <span className="text-muted">{s.duration_ms} ms</span>
              </div>
              <code className="block break-all text-[10px] text-muted">{s.sql}</code>
              {s.error && <div className="mt-1 text-danger">{s.error}</div>}
            </li>
          ))
        ) : (
          <li className="text-xs text-muted">No steps yet. Start session and click BEGIN.</li>
        )}
      </ol>
    </div>
  );
}

function LockPanel({ status }: { status: StatusResponse | null }) {
  if (!status) return null;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="rounded-lg border border-line bg-panel p-3">
        <h4 className="mb-2 text-xs font-extrabold uppercase text-muted">pg_stat_activity</h4>
        <table className="w-full text-[11px]">
          <thead className="text-muted">
            <tr>
              <th className="text-left">PID</th>
              <th className="text-left">State</th>
              <th className="text-left">Wait</th>
              <th className="text-left">Xact age</th>
            </tr>
          </thead>
          <tbody>
            {status.activity.map((a) => (
              <tr key={a.pid} className="border-t border-line">
                <td className="py-1 font-bold">{a.pid}</td>
                <td>{a.state}</td>
                <td>
                  {a.wait_event_type ? `${a.wait_event_type}:${a.wait_event}` : "-"}
                </td>
                <td>{a.xact_age_seconds ?? "-"}s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="rounded-lg border border-line bg-panel p-3">
        <h4 className="mb-2 text-xs font-extrabold uppercase text-muted">pg_locks</h4>
        <table className="w-full text-[11px]">
          <thead className="text-muted">
            <tr>
              <th className="text-left">PID</th>
              <th className="text-left">Type</th>
              <th className="text-left">Relation</th>
              <th className="text-left">Mode</th>
              <th className="text-left">Granted</th>
            </tr>
          </thead>
          <tbody>
            {status.locks.map((l, idx) => (
              <tr key={`${l.pid}-${idx}`} className="border-t border-line">
                <td className="py-1 font-bold">{l.pid}</td>
                <td>{l.locktype}</td>
                <td>{l.relation ?? l.transactionid ?? "-"}</td>
                <td>{l.mode}</td>
                <td>
                  {l.granted ? (
                    <span className="rounded bg-emerald-100 px-1 text-accent-strong">YES</span>
                  ) : (
                    <span className="rounded bg-red-100 px-1 text-danger">NO</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="rounded-lg border border-line bg-panel p-3">
        <h4 className="mb-2 text-xs font-extrabold uppercase text-muted">Wait graph</h4>
        {status.waits.length === 0 ? (
          <p className="text-xs text-muted">No blocking right now.</p>
        ) : (
          <ul className="flex flex-col gap-1 text-[11px]">
            {status.waits.map((w, i) => (
              <li key={i} className="rounded bg-red-50 p-2 text-danger">
                PID <strong>{w.waiting_pid}</strong> is blocked by PID <strong>{w.blocking_pid}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
