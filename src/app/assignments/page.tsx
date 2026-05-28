import { AssignmentClient } from "@/components/assignment-client";

export default function AssignmentsPage() {
  return (
    <>
      <section className="page-header">
        <h1>Driver Assignment</h1>
        <p>Assign a shipment using a PostgreSQL transaction and row-level locks.</p>
      </section>
      <AssignmentClient />
    </>
  );
}
