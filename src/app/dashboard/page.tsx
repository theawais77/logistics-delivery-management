import { query } from "@/lib/db";

export default async function DashboardPage() {
  const result = await query<{
    total_shipments: number;
    active_shipments: number;
    delivered_shipments: number;
    delayed_shipments: number;
  }>(
    `SELECT
      COUNT(*)::int AS total_shipments,
      COUNT(*) FILTER (WHERE status NOT IN ('delivered', 'cancelled'))::int AS active_shipments,
      COUNT(*) FILTER (WHERE status = 'delivered')::int AS delivered_shipments,
      COUNT(*) FILTER (
        WHERE status NOT IN ('delivered', 'cancelled')
        AND expected_delivery_date < CURRENT_DATE
      )::int AS delayed_shipments
     FROM shipments`
  );
  const stats = result.rows[0];

  return (
    <>
      <section className="page-header">
        <h1>Dashboard</h1>
        <p>Operational view backed by aggregate PostgreSQL queries.</p>
      </section>
      <section className="grid">
        <article className="card">
          <span className="muted">Total shipments</span>
          <div className="metric">{stats.total_shipments}</div>
        </article>
        <article className="card">
          <span className="muted">Active shipments</span>
          <div className="metric">{stats.active_shipments}</div>
        </article>
        <article className="card">
          <span className="muted">Delivered</span>
          <div className="metric">{stats.delivered_shipments}</div>
        </article>
        <article className="card">
          <span className="muted">Delayed</span>
          <div className="metric">{stats.delayed_shipments}</div>
        </article>
      </section>
    </>
  );
}
