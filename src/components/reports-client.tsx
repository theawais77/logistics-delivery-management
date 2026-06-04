"use client";

import { useEffect, useState } from "react";

type Row = Record<string, unknown>;
type Reports = Record<string, Row[]>;

const META: Record<string, { title: string; blurb: string }> = {
  statusDistribution: {
    title: "Status distribution",
    blurb: "GROUP BY status — count of shipments in each lifecycle state."
  },
  activeByHub: {
    title: "Active shipments by hub",
    blurb: "JOIN shipments → hubs, filtered to in-flight statuses, grouped by destination hub."
  },
  driverPerformance: {
    title: "Driver performance",
    blurb: "JOIN across assignments, drivers, users — assigned vs delivered per driver."
  },
  paymentSummary: {
    title: "Payment summary",
    blurb: "GROUP BY method, status with SUM(amount) — revenue and collection state."
  },
  delayedShipments: {
    title: "Delayed shipments",
    blurb: "Active shipments past their expected_delivery_date."
  }
};

const ORDER = [
  "statusDistribution",
  "activeByHub",
  "driverPerformance",
  "paymentSummary",
  "delayedShipments"
];

function humanize(key: string) {
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatCell(key: string, value: unknown) {
  if (value === null || value === undefined) return "—";
  if (key === "status") {
    return <span className={`status status-${value}`}>{String(value).replace(/_/g, " ")}</span>;
  }
  if (key === "total_amount" || key === "amount") {
    return `Rs. ${Number(value).toLocaleString()}`;
  }
  if (key === "expected_delivery_date") {
    return new Date(String(value)).toLocaleDateString();
  }
  return String(value);
}

function DataTable({ rows }: { rows: Row[] }) {
  if (!rows || rows.length === 0) return <p className="muted">No rows.</p>;
  const columns = Object.keys(rows[0]);
  return (
    <table>
      <thead>
        <tr>
          {columns.map((col) => (
            <th key={col}>{humanize(col)}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {columns.map((col) => (
              <td key={col}>{formatCell(col, row[col])}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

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

  const keys = ORDER.filter((k) => k in reports).concat(
    Object.keys(reports).filter((k) => !ORDER.includes(k))
  );

  return (
    <div className="report-stack">
      {error && <p className="notice error">{error}</p>}
      {keys.map((name) => (
        <section className="card report-card" key={name}>
          <h3 className="card-title">{META[name]?.title ?? humanize(name)}</h3>
          {META[name] && <p className="muted hint">{META[name].blurb}</p>}
          <div className="table-scroll">
            <DataTable rows={reports[name]} />
          </div>
        </section>
      ))}
      <section className="card report-card">
        <h3 className="card-title">EXPLAIN ANALYZE</h3>
        <p className="muted hint">Run before and after `npm run db:indexes` to compare query plans.</p>
        <pre>{plan.join("\n")}</pre>
      </section>
    </div>
  );
}
