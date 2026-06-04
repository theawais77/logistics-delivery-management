import Link from "next/link";

const concepts = [
  ["Transactions", "Shipment, payment, and first event are committed together."],
  ["Row locks", "Dispatch protects assignments with SELECT FOR UPDATE."],
  ["Indexes", "Tracking, status, hub, and report queries use tuned indexes."],
  ["Reports", "Views and EXPLAIN plans make database behavior visible."]
];

export default function HomePage() {
  return (
    <div className="home-shell">
      <section className="hero app-hero">
        <span className="eyebrow">ADBMS logistics database</span>
        <h1>Control shipments, dispatch drivers, and prove the database work.</h1>
        <p>
          A PostgreSQL-first logistics system designed for the lab demo: normalized schema,
          raw SQL, ACID transactions, row-level locks, indexing, query plans, and reporting.
        </p>
        <div className="actions">
          <Link className="button" href="/dashboard">
            Open control center
          </Link>
          <Link className="button secondary" href="/db">
            ADBMS demos
          </Link>
          <Link className="button secondary" href="/shipments/new">
            Book shipment
          </Link>
        </div>
      </section>

      <section className="workflow-strip">
        {["Book", "Assign", "Track", "Analyze"].map((step, index) => (
          <article key={step} className="workflow-step-card">
            <span>{String(index + 1).padStart(2, "0")}</span>
            <h3>{step}</h3>
          </article>
        ))}
      </section>

      <div className="home-grid">
        <section className="card home-primary">
          <h2>Professor demo path</h2>
          <ol className="demo-path">
            <li>Show schema, ERD, constraints, and normalization.</li>
            <li>Create a shipment and explain the transaction.</li>
            <li>Assign a driver and show row-level locking.</li>
            <li>Run reports and compare EXPLAIN ANALYZE plans.</li>
          </ol>
        </section>
        <section className="card">
          <h2>Database package</h2>
          <p className="muted">
            The submission folder includes SQL scripts, DOCX report, ER diagram, evidence
            notes, seed data, and demo queries for viva.
          </p>
          <Link className="button secondary" href="/reports">
            View reports
          </Link>
        </section>
      </div>

      <section className="concept-grid">
        {concepts.map(([title, text]) => (
          <article className="card concept-card" key={title}>
            <h3>{title}</h3>
            <p className="muted">{text}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
