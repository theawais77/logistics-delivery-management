import { ReportsClient } from "@/components/reports-client";

export default function ReportsPage() {
  return (
    <>
      <section className="page-header">
        <h1>Reports & Query Optimization</h1>
        <p>Review business reports and connect each one to the SQL concept behind it.</p>
      </section>
      <ReportsClient />
    </>
  );
}
