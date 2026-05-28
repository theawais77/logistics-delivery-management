import Link from "next/link";
import type { ReactNode } from "react";

const tabs = [
  { href: "/db", label: "Overview" },
  { href: "/db/schema", label: "Schema / ER" },
  { href: "/db/transactions", label: "Transactions" },
  { href: "/db/concurrency", label: "Concurrency" },
  { href: "/db/indexes", label: "Indexes" },
  { href: "/db/query-plan", label: "Query Plan" },
  { href: "/db/storage", label: "Storage" },
  { href: "/db/triggers", label: "Triggers" }
];

export default function DbLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2 border-b border-line pb-4">
        <h1 className="text-3xl font-extrabold text-ink">ADBMS Concepts</h1>
        <p className="text-muted text-sm">
          Live demos of database internals running against the same PostgreSQL instance that powers the app.
        </p>
      </header>
      <nav className="flex flex-wrap gap-2 border-b border-line pb-3">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className="rounded-md border border-line bg-panel px-3 py-2 text-sm font-bold text-ink hover:border-accent hover:text-accent-strong"
          >
            {t.label}
          </Link>
        ))}
      </nav>
      <section className="min-h-[400px]">{children}</section>
    </div>
  );
}
