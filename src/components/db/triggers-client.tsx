"use client";

import { useEffect, useState } from "react";

type Trigger = {
  trigger_name: string;
  event_manipulation: string;
  event_object_table: string;
  action_timing: string;
  action_statement: string;
};

type Fn = { proname: string; src: string };

type AuditRow = {
  id: number;
  table_name: string;
  record_id: number;
  action: string;
  old_data: unknown;
  new_data: unknown;
  changed_at: string;
};

const STATUSES = ["created", "assigned", "picked_up", "in_transit", "arrived_at_hub", "out_for_delivery", "delivered"];

export function TriggersClient() {
  const [data, setData] = useState<{ triggers: Trigger[]; functions: Fn[]; audit: AuditRow[] } | null>(null);
  const [selectedFn, setSelectedFn] = useState<string>("log_shipment_status_change");
  const [busy, setBusy] = useState(false);

  const load = () =>
    fetch("/api/db/triggers")
      .then((r) => r.json())
      .then(setData);

  useEffect(() => {
    load();
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, []);

  const fire = async (status: string) => {
    setBusy(true);
    try {
      await fetch("/api/db/triggers/fire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      await load();
    } finally {
      setBusy(false);
    }
  };

  const fn = data?.functions.find((f) => f.proname === selectedFn);

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-lg border border-line bg-panel p-3">
        <h4 className="mb-2 text-xs font-extrabold uppercase text-muted">Defined triggers</h4>
        <table className="w-full text-xs">
          <thead className="text-muted">
            <tr>
              <th className="text-left">Name</th>
              <th className="text-left">Table</th>
              <th className="text-left">Timing</th>
              <th className="text-left">Event</th>
              <th className="text-left">Statement</th>
            </tr>
          </thead>
          <tbody>
            {data?.triggers.map((t) => (
              <tr key={`${t.trigger_name}-${t.event_manipulation}`} className="border-t border-line">
                <td className="py-1 font-bold text-ink">{t.trigger_name}</td>
                <td>{t.event_object_table}</td>
                <td>{t.action_timing}</td>
                <td>{t.event_manipulation}</td>
                <td className="font-mono text-[10px] text-muted">{t.action_statement}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-lg border border-line bg-panel p-3">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h4 className="text-xs font-extrabold uppercase text-muted">Function source</h4>
          <select
            className="rounded border border-line p-1 text-xs"
            value={selectedFn}
            onChange={(e) => setSelectedFn(e.target.value)}
          >
            {data?.functions.map((f) => (
              <option key={f.proname} value={f.proname}>
                {f.proname}
              </option>
            ))}
          </select>
        </div>
        <pre className="max-h-[260px] overflow-auto rounded bg-slate-900 p-3 text-[11px] text-emerald-100">
          {fn?.src ?? "Select a function"}
        </pre>
      </section>

      <section className="rounded-lg border border-line bg-panel p-3">
        <h4 className="mb-2 text-xs font-extrabold uppercase text-muted">Fire a status change</h4>
        <p className="text-xs text-muted">
          Updates the lowest-id shipment&apos;s status. Watch the audit feed update because{" "}
          <code>trg_shipments_audit_status</code> runs AFTER UPDATE.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <button
              key={s}
              disabled={busy}
              onClick={() => fire(s)}
              className="rounded border border-line bg-slate-50 px-2 py-1 text-xs font-bold text-ink hover:border-accent disabled:opacity-50"
            >
              Set {s}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-line bg-panel p-3">
        <h4 className="mb-2 text-xs font-extrabold uppercase text-muted">Live audit_logs feed (polls every 2s)</h4>
        <ul className="flex max-h-[340px] flex-col gap-2 overflow-auto">
          {data?.audit.length === 0 ? (
            <li className="text-xs text-muted">No audit rows yet.</li>
          ) : (
            data?.audit.map((row) => (
              <li key={row.id} className="rounded border-l-4 border-accent bg-emerald-50 p-2 text-xs">
                <div className="flex justify-between">
                  <strong>
                    #{row.id} - {row.table_name} - {row.action}
                  </strong>
                  <span className="text-muted">{new Date(row.changed_at).toLocaleTimeString()}</span>
                </div>
                <div className="mt-1 grid gap-1 md:grid-cols-2">
                  <code className="block whitespace-pre-wrap text-[10px] text-danger">
                    old: {JSON.stringify(row.old_data)}
                  </code>
                  <code className="block whitespace-pre-wrap text-[10px] text-accent-strong">
                    new: {JSON.stringify(row.new_data)}
                  </code>
                </div>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
