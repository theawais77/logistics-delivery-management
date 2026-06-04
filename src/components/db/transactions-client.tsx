"use client";

import { useState } from "react";

type Step = {
  step: number;
  label: string;
  sql: string;
  status: "ok" | "error" | "rolled_back";
  duration_ms: number;
  rowCount?: number;
  result?: unknown;
  error?: string;
};

type RunResponse = {
  trackingNumber: string;
  committed: boolean;
  rolledBack: boolean;
  steps: Step[];
};

const STATUS_STYLES: Record<Step["status"], string> = {
  ok: "border-accent bg-emerald-50 text-accent-strong",
  error: "border-danger bg-red-50 text-danger",
  rolled_back: "border-warn bg-amber-50 text-warn"
};

export function TransactionsClient() {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResponse | null>(null);
  const [err, setErr] = useState("");

  const run = async (forceFail: "payment" | "event" | null) => {
    setRunning(true);
    setErr("");
    try {
      const res = await fetch("/api/db/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forceFail })
      });
      const body = (await res.json()) as RunResponse;
      setResult(body);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Request failed");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <button
          disabled={running}
          onClick={() => run(null)}
          className="rounded-md bg-accent px-3 py-2 text-sm font-bold text-white disabled:opacity-60"
        >
          {running ? "Running..." : "Run happy-path transaction (COMMIT)"}
        </button>
        <button
          disabled={running}
          onClick={() => run("payment")}
          className="rounded-md border border-warn bg-amber-50 px-3 py-2 text-sm font-bold text-warn disabled:opacity-60"
        >
          Force failure in payment INSERT
        </button>
        <button
          disabled={running}
          onClick={() => run("event")}
          className="rounded-md border border-danger bg-red-50 px-3 py-2 text-sm font-bold text-danger disabled:opacity-60"
        >
          Force failure in event INSERT
        </button>
      </div>

      {err && <p className="rounded-md bg-red-50 p-2 text-sm text-danger">{err}</p>}

      {result && (
        <div className="flex flex-col gap-3">
          <div className="rounded-md border border-line bg-panel p-3 text-sm">
            <div className="flex flex-wrap gap-3">
              <span>
                <strong>Tracking #:</strong> <code>{result.trackingNumber}</code>
              </span>
              <span>
                <strong>Outcome:</strong>{" "}
                {result.committed ? (
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-accent-strong">COMMITTED</span>
                ) : result.rolledBack ? (
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-warn">ROLLED BACK</span>
                ) : (
                  <span className="rounded bg-red-100 px-2 py-0.5 text-danger">FAILED</span>
                )}
              </span>
              <span>
                <strong>Total steps:</strong> {result.steps.length}
              </span>
              <span>
                <strong>Total time:</strong> {result.steps.reduce((s, x) => s + x.duration_ms, 0)} ms
              </span>
            </div>
          </div>

          <ol className="flex flex-col gap-2">
            {result.steps.map((s) => (
              <li
                key={s.step}
                className={`rounded-md border-l-4 bg-panel p-3 text-sm shadow-sm ${STATUS_STYLES[s.status]}`}
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-extrabold">
                    {s.step}. {s.label}
                  </span>
                  <span className="text-xs">
                    {s.duration_ms} ms
                    {typeof s.rowCount === "number" && ` - ${s.rowCount} row(s)`}
                  </span>
                </div>
                <pre className="mt-2 overflow-auto rounded bg-slate-900 p-2 text-[11px] text-emerald-100">
                  {s.sql.trim()}
                </pre>
                {s.error && (
                  <div className="mt-2 rounded bg-red-100 p-2 text-[11px] text-danger">
                    <strong>PostgreSQL error:</strong> {s.error}
                  </div>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
