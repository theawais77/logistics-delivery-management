import { TrackMapClient } from "@/components/track-map-client";

type Props = { params: Promise<{ trackingNumber: string }> };

export default async function TrackPage({ params }: Props) {
  const { trackingNumber } = await params;
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-2xl font-extrabold text-ink">Live tracking</h1>
        <p className="text-sm text-muted">
          Tracking #<code>{trackingNumber}</code>. Driver path read from <code>driver_locations</code> time-series.
        </p>
      </header>
      <TrackMapClient trackingNumber={trackingNumber} />
    </div>
  );
}
