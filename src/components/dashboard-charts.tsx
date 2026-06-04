"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

type StatusRow = { status: string; total: number };
type HubRow = { name: string; city: string; active_shipments: number };

type Reports = {
  statusDistribution?: StatusRow[];
  activeByHub?: HubRow[];
};

const STATUS_COLORS: Record<string, string> = {
  created: "#64727c",
  assigned: "#1d4ed8",
  picked_up: "#1e5fc0",
  in_transit: "#1e5fc0",
  arrived_at_hub: "#3b82f6",
  out_for_delivery: "#2563eb",
  delivered: "#0f7a6f",
  delayed: "#b45309",
  cancelled: "#b42318"
};

const labelize = (s: string) => s.replace(/_/g, " ");

export function DashboardCharts() {
  const [data, setData] = useState<Reports>({});
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/reports")
      .then(async (res) => {
        if (!res.ok) throw new Error("reports");
        return res.json() as Promise<Reports>;
      })
      .then(setData)
      .catch(() => setError("Could not load chart data."));
  }, []);

  const statusData = (data.statusDistribution ?? []).map((r) => ({
    name: labelize(r.status),
    key: r.status,
    value: Number(r.total)
  }));

  const hubData = (data.activeByHub ?? []).slice(0, 8).map((r) => ({
    name: r.name,
    value: Number(r.active_shipments)
  }));

  if (error) return <p className="notice error">{error}</p>;

  return (
    <section className="chart-grid">
      <article className="card chart-card">
        <h3 className="card-title">Shipments by status</h3>
        <p className="muted hint">GROUP BY status over the shipments table.</p>
        {statusData.length === 0 ? (
          <p className="muted chart-empty">No shipment data yet.</p>
        ) : (
          <div className="chart-body chart-donut">
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={2}
                  stroke="none"
                >
                  {statusData.map((entry) => (
                    <Cell key={entry.key} fill={STATUS_COLORS[entry.key] ?? "#94a3b8"} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #e3e9ed",
                    boxShadow: "0 4px 12px rgba(15,27,34,0.08)",
                    fontSize: 13
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <ul className="chart-legend">
              {statusData.map((entry) => (
                <li key={entry.key}>
                  <span
                    className="legend-dot"
                    style={{ background: STATUS_COLORS[entry.key] ?? "#94a3b8" }}
                  />
                  <span className="legend-label">{entry.name}</span>
                  <span className="legend-value">{entry.value}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>

      <article className="card chart-card">
        <h3 className="card-title">Active shipments by hub</h3>
        <p className="muted hint">JOIN shipments to hubs, filtered to in-flight statuses.</p>
        {hubData.length === 0 ? (
          <p className="muted chart-empty">No active shipments.</p>
        ) : (
          <div className="chart-body">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={hubData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#64727c" }}
                  tickLine={false}
                  axisLine={{ stroke: "#e3e9ed" }}
                  interval={0}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#64727c" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: "#f4f6f8" }}
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #e3e9ed",
                    boxShadow: "0 4px 12px rgba(15,27,34,0.08)",
                    fontSize: 13
                  }}
                />
                <Bar dataKey="value" fill="#0f7a6f" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </article>
    </section>
  );
}
