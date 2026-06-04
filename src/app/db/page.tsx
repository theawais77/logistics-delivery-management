import Link from "next/link";

const cards = [
  {
    href: "/db/schema",
    title: "Schema & Normalization",
    blurb: "Live ER diagram pulled from information_schema. Click any table for columns, FKs, and 1NF to 3NF reasoning.",
    concept: "ERD"
  },
  {
    href: "/db/transactions",
    title: "Transactions & ACID",
    blurb: "Step through shipment creation: BEGIN, three INSERTs, then COMMIT or forced ROLLBACK.",
    concept: "ACID"
  },
  {
    href: "/db/concurrency",
    title: "Concurrency Control",
    blurb: "Race two sessions against the same row. See SELECT FOR UPDATE block the second session.",
    concept: "Locks"
  },
  {
    href: "/db/indexes",
    title: "Indexing Strategy",
    blurb: "Drop and recreate indexes. Compare EXPLAIN ANALYZE plans on seeded data.",
    concept: "Indexes"
  },
  {
    href: "/db/query-plan",
    title: "Query Optimization",
    blurb: "Paste a SELECT query and render EXPLAIN ANALYZE as a cost-colored plan tree.",
    concept: "Planner"
  },
  {
    href: "/db/storage",
    title: "Disk & Storage",
    blurb: "Heap sizes, live/dead tuples, last vacuum, and VACUUM ANALYZE maintenance.",
    concept: "Storage"
  },
  {
    href: "/db/triggers",
    title: "Triggers & Audit",
    blurb: "Defined triggers, function source, and a live tail of audit_logs as shipment statuses change.",
    concept: "Triggers"
  }
];

export default function DbOverviewPage() {
  return (
    <div className="db-overview">
      <section className="card db-demo-guide">
        <span className="eyebrow">Presentation order</span>
        <h2>Use this path for viva</h2>
        <ol className="demo-path">
          <li>Schema and normalization</li>
          <li>Transactions and rollback</li>
          <li>Concurrency with row locks</li>
          <li>Indexes and query plans</li>
          <li>Triggers, audit, storage</li>
        </ol>
      </section>

      <section className="concept-grid">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="card concept-card db-concept-link">
            <span className="eyebrow">{c.concept}</span>
            <h2>{c.title}</h2>
            <p className="muted">{c.blurb}</p>
            <span className="quick-arrow">Open demo</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
