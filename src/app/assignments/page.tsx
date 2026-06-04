import { AssignmentClient } from "@/components/assignment-client";

export default function AssignmentsPage() {
  return (
    <>
      <section className="page-header">
        <h1>Driver Assignment</h1>
        <p>Dispatch shipments with a PostgreSQL transaction and row-level locking.</p>
      </section>
      <AssignmentClient />
    </>
  );
}
