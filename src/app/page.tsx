import Link from "next/link";

export default function HomePage() {
  return (
    <section className="hero">
      <h1>Logistics & Delivery Management System</h1>
      <p>
        A database-first ADBMS project built with Next.js and PostgreSQL. The app demonstrates raw SQL,
        transactions, indexing, query optimization, concurrency control, and ACID properties.
      </p>
      <div className="actions">
        <Link className="button" href="/dashboard">
          Open dashboard
        </Link>
        <Link className="button secondary" href="/reports">
          View reports
        </Link>
      </div>
      <div className="grid">
        <article className="card">
          <h2>Raw SQL</h2>
          <p className="muted">Important database operations are written as visible PostgreSQL queries.</p>
        </article>
        <article className="card">
          <h2>Transactions</h2>
          <p className="muted">Shipment creation and status updates use commit/rollback behavior.</p>
        </article>
        <article className="card">
          <h2>Concurrency</h2>
          <p className="muted">Driver assignment uses row locking with `SELECT ... FOR UPDATE`.</p>
        </article>
      </div>
    </section>
  );
}
