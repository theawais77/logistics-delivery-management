"use client";

import { useEffect, useMemo, useState } from "react";

type Row = Record<string, unknown>;
type Reports = Record<string, Row[]>;

const META: Record<string, { title: string; blurb: string; concept: string }> = {
  statusDistribution: {
    title: "Status distribution",
    blurb: "Count of shipments in each lifecycle state.",
    concept: "GROUP BY"
  },
  activeByHub: {
    title: "Active shipments by hub",
    blurb: "In-flight shipments grouped by destination hub.",
    concept: "JOIN + filtered aggregate"
  },
  driverPerformance: {
    title: "Driver performance",
    blurb: "Assigned vs delivered shipments per driver.",
    concept: "multi-table JOIN"
  },
  paymentSummary: {
    title: "Payment summary",
    blurb: "COD/prepaid revenue and collection state.",
    concept: "SUM + GROUP BY"
  },
  delayedShipments: {
    title: "Delayed shipments",
    blurb: "Active shipments past expected delivery date.",
    concept: "date filter"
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
  if (value === null || value === undefined) return "-";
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
  const [active, setActive] = useState("statusDistribution");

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

  const summary = useMemo(() => {
    const statusRows = reports.statusDistribution ?? [];
    const paymentRows = reports.paymentSummary ?? [];
    const activeRows = reports.activeByHub ?? [];
    const delayedRows = reports.delayedShipments ?? [];
    const totalShipments = statusRows.reduce((sum, row) => sum + Number(row.total ?? 0), 0);
    const totalRevenue = paymentRows.reduce((sum, row) => sum + Number(row.total_amount ?? 0), 0);
    const busiestHub = activeRows[0]?.name ? String(activeRows[0].name) : "-";
    return { totalShipments, totalRevenue, busiestHub, delayedCount: delayedRows.length };
  }, [reports]);

  const activeRows = reports[active] ?? [];

  return (
    <div className="analytics-layout">
      {error && <p className="notice error">{error}</p>}
      <section className="queue-summary">
        <article className="card mini-stat">
          <span className="muted">Shipments</span>
          <strong>{summary.totalShipments}</strong>
        </article>
        <article className="card mini-stat">
          <span className="muted">Revenue</span>
          <strong>Rs. {summary.totalRevenue.toLocaleString()}</strong>
        </article>
        <article className="card mini-stat">
          <span className="muted">Busiest hub</span>
          <strong>{summary.busiestHub}</strong>
        </article>
        <article className="card mini-stat">
          <span className="muted">Delayed</span>
          <strong>{summary.delayedCount}</strong>
        </article>
      </section>

      <section className="report-tabs">
        {keys.map((name) => (
          <button
            key={name}
            type="button"
            className={active === name ? "secondary status-tab active" : "secondary status-tab"}
            onClick={() => setActive(name)}
          >
            {META[name]?.title ?? humanize(name)}
          </button>
        ))}
      </section>

      <section className="card report-card">
        <div className="section-head">
          <div>
            <span className="eyebrow">{META[active]?.concept ?? "SQL report"}</span>
            <h2>{META[active]?.title ?? humanize(active)}</h2>
            <p className="muted">{META[active]?.blurb ?? "Database-backed report query."}</p>
          </div>
        </div>
        <div className="table-scroll">
          <DataTable rows={activeRows} />
        </div>
      </section>

      <section className="card report-card">
        <div className="section-head">
          <div>
            <span className="eyebrow">Query optimization</span>
            <h2>EXPLAIN ANALYZE plan</h2>
            <p className="muted">Use this before and after indexes to discuss scan type, cost, and execution time.</p>
          </div>
        </div>
        <pre>{plan.join("\n")}</pre>
      </section>
    </div>
  );
}
