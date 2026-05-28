import { ShipmentCreateForm } from "@/components/shipment-create-form";

export default function NewShipmentPage() {
  return (
    <>
      <section className="page-header">
        <h1>Create Shipment</h1>
        <p>This form inserts shipment, payment, and first tracking event inside one transaction.</p>
      </section>
      <ShipmentCreateForm />
    </>
  );
}
