import { ShipmentsClient } from "@/components/shipments-client";

export default function ShipmentsPage() {
  return (
    <>
      <section className="page-header">
        <h1>Shipments</h1>
        <p>Operational queue for searching, tracking, and updating shipments from PostgreSQL.</p>
      </section>
      <ShipmentsClient />
    </>
  );
}
