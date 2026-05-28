import { ReportsClient } from "@/components/reports-client";

export default function ReportsPage() {
  return (
    <>
      <section className="page-header">
        <h1>Reports & Query Optimization</h1>
        <p>Report queries show grouping, filtering, joins, and `EXPLAIN ANALYZE` output.</p>
      </section>
      <ReportsClient />
    </>
  );
}
