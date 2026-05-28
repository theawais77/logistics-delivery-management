"use client";

import { useEffect, useState } from "react";

type Reports = Record<string, Record<string, unknown>[]>;

export function ReportsClient() {
  const [reports, setReports] = useState<Reports>({});
  const [plan, setPlan] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([fetch("/api/reports"), fetch("/api/reports/explain")])
      .then(async ([reportsRes, explainRes]) => {
        const reportsBody = (await reportsRes.json()) as Reports;
        const explainBody = (await explainRes.json()) as { plan: string[] };
        setReports(reportsBody);
        setPlan(explainBody.plan ?? []);
      })
      .catch(() => setError("Could not load reports."));
  }, []);

  return (
    <div className="grid">
      {error && <p className="notice error">{error}</p>}
      {Object.entries(reports).map(([name, rows]) => (
        <section className="card" key={name}>
          <h2>{name}</h2>
          <pre>{JSON.stringify(rows, null, 2)}</pre>
        </section>
      ))}
      <section className="card">
        <h2>EXPLAIN ANALYZE</h2>
        <p className="muted">Run before and after `npm run db:indexes` to compare query plans.</p>
        <pre>{plan.join("\n")}</pre>
      </section>
    </div>
  );
}
