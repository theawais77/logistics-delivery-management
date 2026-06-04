"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const TrackMap = dynamic(() => import("./track-map").then((m) => m.TrackMap), {
  ssr: false,
  loading: () => <div className="h-[500px] rounded-lg border border-line bg-slate-50" />
});

type TrackData = {
  shipment: {
    id: number;
    tracking_number: string;
    status: string;
    sender_name: string;
    receiver_name: string;
    receiver_address: string;
    receiver_latitude: string | null;
    receiver_longitude: string | null;
    origin_hub: string;
    origin_lat: string | null;
    origin_lng: string | null;
    destination_hub: string;
    dest_lat: string | null;
    dest_lng: string | null;
    expected_delivery_date: string;
    driver_name: string | null;
  };
  events: { id: number; status: string; location: string; notes: string | null; event_time: string }[];
  path: { lat: number; lng: number; recordedAt: string; speedKmh: number | null }[];
};

export function TrackMapClient({ trackingNumber }: { trackingNumber: string }) {
  const [data, setData] = useState<TrackData | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const r = await fetch(`/api/track/${trackingNumber}`);
        if (!r.ok) {
          const body = await r.json().catch(() => ({}));
          setErr(body.error ?? "Failed to load");
          return;
        }
        setData((await r.json()) as TrackData);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Load failed");
      }
    };
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [trackingNumber]);

  if (err) return <p className="rounded bg-red-50 p-3 text-sm text-danger">{err}</p>;
  if (!data) return <p className="text-sm text-muted">Loading...</p>;

  const { shipment, events, path } = data;
  const origin = shipment.origin_lat && shipment.origin_lng ? { lat: Number(shipment.origin_lat), lng: Number(shipment.origin_lng), name: shipment.origin_hub } : null;
  const dest = shipment.dest_lat && shipment.dest_lng ? { lat: Number(shipment.dest_lat), lng: Number(shipment.dest_lng), name: shipment.destination_hub } : null;
  const receiver =
    shipment.receiver_latitude && shipment.receiver_longitude
      ? { lat: Number(shipment.receiver_latitude), lng: Number(shipment.receiver_longitude) }
      : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="overflow-hidden rounded-lg border border-line">
        <TrackMap origin={origin} destination={dest} receiver={receiver} path={path} />
      </div>
      <aside className="flex flex-col gap-3 rounded-lg border border-line bg-panel p-4">
        <div>
          <h3 className="text-sm font-extrabold uppercase text-muted">Status</h3>
          <p className="text-lg font-extrabold text-accent-strong">{shipment.status}</p>
        </div>
        <div className="text-xs">
          <div>
            <strong>From:</strong> {shipment.sender_name} - {shipment.origin_hub}
          </div>
          <div>
            <strong>To:</strong> {shipment.receiver_name} - {shipment.destination_hub}
          </div>
          <div>
            <strong>Address:</strong> {shipment.receiver_address}
          </div>
          <div>
            <strong>ETA:</strong> {shipment.expected_delivery_date}
          </div>
          {shipment.driver_name && (
            <div>
              <strong>Driver:</strong> {shipment.driver_name}
            </div>
          )}
          <div>
            <strong>Path points:</strong> {path.length}
          </div>
        </div>
        <div>
          <h3 className="text-xs font-extrabold uppercase text-muted">Timeline</h3>
          <ul className="mt-2 flex max-h-[300px] flex-col gap-2 overflow-auto">
            {events.length === 0 ? (
              <li className="text-xs text-muted">No events yet.</li>
            ) : (
              events.map((e) => (
                <li key={e.id} className="rounded border-l-4 border-accent bg-emerald-50 p-2 text-[11px]">
                  <div className="flex justify-between">
                    <strong>{e.status}</strong>
                    <span className="text-muted">{new Date(e.event_time).toLocaleString()}</span>
                  </div>
                  <div>{e.location}</div>
                  {e.notes && <div className="text-muted">{e.notes}</div>}
                </li>
              ))
            )}
          </ul>
        </div>
      </aside>
    </div>
  );
}
