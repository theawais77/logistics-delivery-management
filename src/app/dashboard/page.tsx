import { DashboardClient } from "@/components/dashboard-client";

export default function DashboardPage() {
  return (
    <>
      <section className="page-header">
        <h1>Dashboard</h1>
        <p>Operational view backed by aggregate PostgreSQL queries.</p>
      </section>
      <DashboardClient />
    </>
  );
}
