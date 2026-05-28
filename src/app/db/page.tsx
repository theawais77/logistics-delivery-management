import Link from "next/link";

const cards = [
  {
    href: "/db/schema",
    title: "Schema & Normalization",
    blurb: "Live ER diagram pulled from information_schema. Click any table for columns, FKs and 1NF→3NF reasoning."
  },
  {
    href: "/db/transactions",
    title: "Transactions & ACID",
    blurb: "Step through a shipment-creation transaction. Watch BEGIN → INSERT × 3 → COMMIT or force a ROLLBACK."
  },
  {
    href: "/db/concurrency",
    title: "Concurrency Control",
    blurb: "Race two sessions against the same row. See SELECT FOR UPDATE block the second session, and inspect pg_locks live."
  },
  {
    href: "/db/indexes",
    title: "Indexing Strategy",
    blurb: "Drop and recreate indexes. Compare EXPLAIN ANALYZE plans and execution time side-by-side on a seeded dataset."
  },
  {
    href: "/db/query-plan",
    title: "Query Optimization",
    blurb: "Paste any SELECT. See EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) rendered as a cost-coloured plan tree."
  },
  {
    href: "/db/storage",
    title: "Disk & Storage",
    blurb: "Heap sizes, live/dead tuples, last vacuum. Trigger VACUUM ANALYZE and watch bloat go down."
  },
  {
    href: "/db/triggers",
    title: "Triggers & Audit",
    blurb: "Defined triggers, function source, and a live tail of audit_logs as you change shipment statuses."
  }
];

export default function DbOverviewPage() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {cards.map((c) => (
        <Link
          key={c.href}
          href={c.href}
          className="group flex flex-col gap-3 rounded-xl border border-line bg-panel p-5 transition hover:border-accent hover:shadow-md"
        >
          <h2 className="text-lg font-extrabold text-accent-strong group-hover:underline">
            {c.title}
          </h2>
          <p className="text-sm leading-relaxed text-muted">{c.blurb}</p>
          <span className="mt-auto text-xs font-bold text-accent">Open demo →</span>
        </Link>
      ))}
    </div>
  );
}
