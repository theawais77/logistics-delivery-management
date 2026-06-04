"use client";

import { useEffect, useState } from "react";
import { DashboardCharts } from "@/components/dashboard-charts";

type Stats = {
  total_shipments: number;
  active_shipments: number;
  delivered_shipments: number;
  delayed_shipments: number;
};

const emptyStats: Stats = {
  total_shipments: 0,
  active_shipments: 0,
  delivered_shipments: 0,
  delayed_shipments: 0
};

export function DashboardClient({ showCharts = true }: { showCharts?: boolean }) {
  const [stats, setStats] = useState<Stats>(emptyStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/dashboard")
      .then(async (response) => {
        if (!response.ok) {
          const body = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error ?? "Could not load dashboard stats.");
        }
        return response.json() as Promise<Stats>;
      })
      .then(setStats)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load dashboard stats."))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    ["Total shipments", stats.total_shipments],
    ["Active shipments", stats.active_shipments],
    ["Delivered", stats.delivered_shipments],
    ["Delayed", stats.delayed_shipments]
  ] as const;

  return (
    <>
      {error && <p className="notice error">{error}</p>}
      <section className="grid stat-grid">
        {cards.map(([label, value]) => (
          <article className="card stat-card" key={label}>
            <span className="muted">{label}</span>
            <div className="metric">{loading ? "..." : value}</div>
          </article>
        ))}
      </section>
      {showCharts && <DashboardCharts />}
    </>
  );
}
