import { ShipmentCreateForm } from "@/components/shipment-create-form";

export default function NewShipmentPage() {
  return (
    <>
      <section className="page-header">
        <h1>Create Shipment</h1>
        <p>Book a parcel through a guided workflow backed by an atomic database transaction.</p>
      </section>
      <ShipmentCreateForm />
    </>
  );
}
