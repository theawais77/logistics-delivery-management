"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type TableStat = {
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
};

export function StorageClient() {
  const [tables, setTables] = useState<TableStat[]>([]);
  const [busy, setBusy] = useState<string>("");
  const [msg, setMsg] = useState("");

  const load = () =>
    fetch("/api/db/storage")
      .then((r) => r.json())
      .then((b) => setTables(b.tables ?? []));

  useEffect(() => {
    load();
  }, []);

  const run = async (table: string, action: "vacuum" | "analyze" | "vacuum_full") => {
    setBusy(`${action}:${table}`);
    setMsg("");
    try {
      const r = await fetch("/api/db/storage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, table })
      });
      const body = await r.json();
      if (!r.ok) setMsg(body.error ?? "Failed");
      else setMsg(`${action.toUpperCase()} ${table} took ${body.ms} ms`);
      await load();
    } finally {
      setBusy("");
    }
  };

  const chartData = tables.map((t) => ({
    name: t.relname,
    heap: Math.round(t.heap_bytes / 1024),
    index: Math.round(t.index_bytes / 1024),
    toast: Math.round(t.toast_bytes / 1024)
  }));

  return (
    <div className="flex flex-col gap-4">
      {msg && <p className="rounded bg-emerald-50 p-2 text-sm text-accent-strong">{msg}</p>}

      <div className="rounded-lg border border-line bg-panel p-3">
        <h4 className="mb-2 text-xs font-extrabold uppercase text-muted">Size per table (KB)</h4>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" fontSize={10} angle={-25} textAnchor="end" height={70} interval={0} />
            <YAxis fontSize={10} unit=" KB" />
            <Tooltip />
            <Bar dataKey="heap" stackId="a" fill="#0f7a6f" name="Heap" />
            <Bar dataKey="index" stackId="a" fill="#b45309" name="Indexes" />
            <Bar dataKey="toast" stackId="a" fill="#5f6b74" name="TOAST" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="overflow-auto rounded-lg border border-line bg-panel">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-[10px] uppercase text-muted">
            <tr>
              <th className="p-2 text-left">Table</th>
              <th className="p-2 text-right">Live tup</th>
              <th className="p-2 text-right">Dead tup</th>
              <th className="p-2 text-right">Bloat %</th>
              <th className="p-2 text-right">Heap</th>
              <th className="p-2 text-right">Indexes</th>
              <th className="p-2 text-right">TOAST</th>
              <th className="p-2 text-right">Pages</th>
              <th className="p-2 text-left">Last vacuum</th>
              <th className="p-2 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tables.map((t) => {
              const total = t.n_live_tup + t.n_dead_tup;
              const bloat = total > 0 ? ((t.n_dead_tup / total) * 100).toFixed(1) : "0.0";
              const lastVac = t.last_vacuum ?? t.last_autovacuum;
              return (
                <tr key={t.relname} className="border-t border-line">
                  <td className="p-2 font-bold text-ink">{t.relname}</td>
                  <td className="p-2 text-right">{t.n_live_tup}</td>
                  <td className="p-2 text-right">{t.n_dead_tup}</td>
                  <td className="p-2 text-right">
                    <span
                      className={
                        Number(bloat) > 20
                          ? "rounded bg-red-100 px-1 text-danger"
                          : Number(bloat) > 5
                            ? "rounded bg-amber-100 px-1 text-warn"
                            : "rounded bg-emerald-100 px-1 text-accent-strong"
                      }
                    >
                      {bloat}%
                    </span>
                  </td>
                  <td className="p-2 text-right">{t.heap_pretty}</td>
                  <td className="p-2 text-right">{t.index_pretty}</td>
                  <td className="p-2 text-right">{t.toast_pretty}</td>
                  <td className="p-2 text-right">{t.page_count}</td>
                  <td className="p-2 text-[10px] text-muted">{lastVac ? new Date(lastVac).toLocaleString() : "-"}</td>
                  <td className="p-2">
                    <div className="flex gap-1">
                      <button
                        onClick={() => run(t.relname, "vacuum")}
                        disabled={busy.includes(t.relname)}
                        className="rounded bg-emerald-100 px-2 py-1 text-[10px] font-bold text-accent-strong disabled:opacity-50"
                      >
                        VACUUM
                      </button>
                      <button
                        onClick={() => run(t.relname, "analyze")}
                        disabled={busy.includes(t.relname)}
                        className="rounded bg-slate-200 px-2 py-1 text-[10px] font-bold text-ink disabled:opacity-50"
                      >
                        ANALYZE
                      </button>
                      <button
                        onClick={() => run(t.relname, "vacuum_full")}
                        disabled={busy.includes(t.relname)}
                        className="rounded bg-red-100 px-2 py-1 text-[10px] font-bold text-danger disabled:opacity-50"
                      >
                        VACUUM FULL
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <details className="rounded-lg border border-line bg-panel p-3 text-sm">
        <summary className="cursor-pointer font-bold text-ink">How PostgreSQL stores rows on disk</summary>
        <ul className="mt-2 list-disc pl-5 text-xs text-muted">
          <li>Each table is a heap of 8 KB pages. Page count = heap_bytes / 8192.</li>
          <li>Indexes live in separate relations; their size is reported by pg_indexes_size.</li>
          <li>Wide values are off-loaded to a TOAST relation (Oversized Attribute Storage Technique).</li>
          <li>UPDATE/DELETE leave dead tuples behind. VACUUM reclaims them; VACUUM FULL rewrites the heap.</li>
        </ul>
      </details>
    </div>
  );
}
