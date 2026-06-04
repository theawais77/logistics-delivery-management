"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Demo = {
  id: string;
  label: string;
  description: string;
  indexName: string;
  createSql: string;
  testSql: string;
};

type Plan = {
  Plan: {
    "Node Type": string;
    "Total Cost": number;
    "Actual Total Time": number;
    "Actual Rows": number;
    Plans?: Plan["Plan"][];
    [k: string]: unknown;
  };
  "Execution Time": number;
  "Planning Time": number;
};

type RunResponse = {
  demo: Demo;
  before: Plan;
  after: Plan;
};

type Info = {
  demos: Demo[];
  stats: { indexrelname: string; idx_scan: number; idx_tup_read: number }[];
  sizes: { indexname: string; pretty: string; bytes: number }[];
  shipmentCount: number;
};

export function IndexesClient() {
  const [info, setInfo] = useState<Info | null>(null);
  const [active, setActive] = useState<string>("status_created_at");
  const [run, setRun] = useState<RunResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [seedBusy, setSeedBusy] = useState(false);

  const loadInfo = () =>
    fetch("/api/db/indexes")
      .then((r) => r.json())
      .then(setInfo);

  useEffect(() => {
    loadInfo();
  }, []);

  const execute = async () => {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/db/indexes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoId: active })
      });
      const body = (await r.json()) as RunResponse;
      setRun(body);
      loadInfo();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Run failed");
    } finally {
      setBusy(false);
    }
  };

  const seed = async () => {
    setSeedBusy(true);
    setErr("");
    try {
      await fetch("/api/db/seed-bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: 10_000 })
      });
      await loadInfo();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Seed failed");
    } finally {
      setSeedBusy(false);
    }
  };

  const chartData = run
    ? [
        { phase: "Without index", time_ms: run.before["Execution Time"] },
        { phase: "With index", time_ms: run.after["Execution Time"] }
      ]
    : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-panel p-3 text-sm">
        <span>
          <strong>{info?.shipmentCount ?? "-"}</strong> shipment rows
        </span>
        <button
          onClick={seed}
          disabled={seedBusy}
          className="rounded bg-slate-200 px-3 py-1 text-xs font-bold text-ink disabled:opacity-50"
        >
          {seedBusy ? "Seeding..." : "Generate 10,000 demo shipments"}
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {info?.demos.map((d) => (
          <button
            key={d.id}
            onClick={() => setActive(d.id)}
            className={`rounded-lg border p-3 text-left ${
              active === d.id ? "border-accent bg-emerald-50" : "border-line bg-panel"
            }`}
          >
            <div className="text-sm font-extrabold text-ink">{d.label}</div>
            <div className="mt-1 text-xs text-muted">{d.description}</div>
            <code className="mt-2 block break-all text-[10px] text-muted">{d.indexName}</code>
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <button
          onClick={execute}
          disabled={busy}
          className="rounded bg-accent px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
        >
          {busy ? "Running..." : "Drop -> EXPLAIN -> Create -> EXPLAIN"}
        </button>
      </div>

      {err && <p className="rounded bg-red-50 p-2 text-sm text-danger">{err}</p>}

      {run && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-lg border border-line bg-panel p-3 lg:col-span-1">
            <h4 className="mb-2 text-xs font-extrabold uppercase text-muted">Execution time</h4>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="phase" fontSize={11} />
                <YAxis fontSize={11} unit=" ms" />
                <Tooltip />
                <Bar dataKey="time_ms" fill="#0f7a6f" />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-2 text-xs">
              <div>
                Speedup:{" "}
                <strong className="text-accent-strong">
                  {(run.before["Execution Time"] / run.after["Execution Time"]).toFixed(2)}x
                </strong>
              </div>
              <div>
                Planning before: {run.before["Planning Time"].toFixed(2)} ms - after:{" "}
                {run.after["Planning Time"].toFixed(2)} ms
              </div>
            </div>
          </div>

          <PlanCard title="Plan without index" plan={run.before} />
          <PlanCard title="Plan with index" plan={run.after} accent />
        </div>
      )}

      {info && (
        <div className="rounded-lg border border-line bg-panel p-3">
          <h4 className="mb-2 text-xs font-extrabold uppercase text-muted">Live pg_stat_user_indexes</h4>
          <table className="w-full text-[11px]">
            <thead className="text-muted">
              <tr>
                <th className="text-left">Index</th>
                <th className="text-right">Scans</th>
                <th className="text-right">Tuples read</th>
                <th className="text-right">Size</th>
              </tr>
            </thead>
            <tbody>
              {info.stats.map((s) => {
                const size = info.sizes.find((x) => x.indexname === s.indexrelname);
                return (
                  <tr key={s.indexrelname} className="border-t border-line">
                    <td className="py-1 font-mono">{s.indexrelname}</td>
                    <td className="text-right">{s.idx_scan}</td>
                    <td className="text-right">{s.idx_tup_read}</td>
                    <td className="text-right">{size?.pretty ?? "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function PlanCard({ title, plan, accent }: { title: string; plan: Plan; accent?: boolean }) {
  return (
    <div className={`rounded-lg border p-3 ${accent ? "border-accent bg-emerald-50" : "border-line bg-panel"}`}>
      <h4 className="mb-2 text-xs font-extrabold uppercase text-muted">{title}</h4>
      <div className="text-xs">
        <div>
          <strong>Exec:</strong> {plan["Execution Time"].toFixed(3)} ms
        </div>
        <div>
          <strong>Top node:</strong> {plan.Plan["Node Type"]}
        </div>
        <div>
          <strong>Total cost:</strong> {plan.Plan["Total Cost"].toFixed(2)}
        </div>
        <div>
          <strong>Rows:</strong> {plan.Plan["Actual Rows"]}
        </div>
      </div>
      <pre className="mt-2 max-h-[220px] overflow-auto rounded bg-slate-900 p-2 text-[10px] text-emerald-100">
        {JSON.stringify(plan.Plan, null, 2)}
      </pre>
    </div>
  );
}
