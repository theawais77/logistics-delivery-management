import { ShipmentsClient } from "@/components/shipments-client";

export default function ShipmentsPage() {
  return (
    <>
      <section className="page-header">
        <h1>Shipments</h1>
        <p>Search, filter, and inspect shipment records from PostgreSQL.</p>
      </section>
      <ShipmentsClient />
    </>
  );
}
