import { ShipmentDetailClient } from "@/components/shipment-detail-client";

type Props = {
  params: Promise<{ trackingNumber: string }>;
};

export default async function ShipmentDetailPage({ params }: Props) {
  const { trackingNumber } = await params;

  return (
    <>
      <section className="page-header">
        <h1>Shipment Tracking</h1>
        <p>Tracking history is read from the normalized `shipment_events` table.</p>
      </section>
      <ShipmentDetailClient trackingNumber={trackingNumber} />
    </>
  );
}
