"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { ShipmentStepper } from "@/components/shipment-stepper";
import { STATUS_LABELS, nextStatuses } from "@/lib/shipment-status";

type Shipment = {
  id: string;
  tracking_number: string;
  sender_name: string;
  receiver_name: string;
  receiver_address: string;
  origin_hub: string;
  destination_hub: string;
  status: string;
  service_type: string;
  expected_delivery_date: string;
  payment_method: string;
  payment_status: string;
  amount: string;
};

type Event = {
  id: string;
  status: string;
  location: string;
  notes: string | null;
  event_time: string;
};

export function ShipmentDetailClient({ trackingNumber }: { trackingNumber: string }) {
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function load() {
    setError("");
    const response = await fetch(`/api/tracking/${trackingNumber}`);
    const body = (await response.json()) as { shipment?: Shipment; events?: Event[]; error?: string };
    if (!response.ok || !body.shipment) {
      setError(body.error ?? "Shipment not found.");
      return;
    }
    setShipment(body.shipment);
    setEvents(body.events ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function updateStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!shipment) return;
    setError("");
    setOk("");
    const form = new FormData(event.currentTarget);
    const response = await fetch(`/api/shipments/${shipment.id}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries()))
    });
    const body = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? "Could not update status.");
      return;
    }
    setOk("Status updated and tracking event inserted in one transaction.");
    await load();
  }

  if (error && !shipment) return <p className="notice error">{error}</p>;
  if (!shipment) return <p className="muted">Loading shipment...</p>;

  const options = nextStatuses(shipment.status);

  return (
    <div className="detail-grid">
      <section className="card span-2">
        <div className="detail-head">
          <div>
            <span className="muted">Tracking number</span>
            <h2 className="detail-title">{shipment.tracking_number}</h2>
          </div>
          <span className={`status status-${shipment.status}`}>{shipment.status.replace(/_/g, " ")}</span>
        </div>
        <ShipmentStepper status={shipment.status} />
      </section>
      <section className="card">
        <h3 className="card-title">Shipment details</h3>
        <p>
          <strong>{shipment.sender_name}</strong> to <strong>{shipment.receiver_name}</strong>
        </p>
        <p className="muted">{shipment.receiver_address}</p>
        <p>
          {shipment.origin_hub} to {shipment.destination_hub}
        </p>
        <p>
          {shipment.payment_method} payment is {shipment.payment_status}; Rs. {shipment.amount}
        </p>
        <p>
          <Link className="button" href={`/track/${shipment.tracking_number}`}>
            Open live map
          </Link>
        </p>
      </section>
      <form className="form" onSubmit={updateStatus}>
        <h3 className="card-title">Update status</h3>
        <p className="muted hint">
          Next states enforced by a DB state-machine trigger. Change + tracking event commit in one transaction.
        </p>
        {options.length === 0 ? (
          <p className="muted">
            Shipment is <strong>{shipment.status}</strong> — a terminal state. No further updates.
          </p>
        ) : (
          <>
            <label>
              Status
              <select name="status" defaultValue={options[0]}>
                {options.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Location
              <input name="location" defaultValue={shipment.destination_hub} required />
            </label>
            <label>
              Notes
              <textarea name="notes" defaultValue="Status updated from frontend" />
            </label>
            {ok && <p className="notice ok">{ok}</p>}
            {error && <p className="notice error">{error}</p>}
            <button type="submit">Update with transaction</button>
          </>
        )}
      </form>
      <section className="card span-2">
        <h3 className="card-title">Tracking history</h3>
        <ul className="timeline">
          {events.map((item) => (
            <li key={item.id}>
              <span className={`status status-${item.status}`}>{item.status.replace(/_/g, " ")}</span>
              <p className="timeline-loc">{item.location}</p>
              {item.notes && <p className="muted">{item.notes}</p>}
              <small className="muted">{new Date(item.event_time).toLocaleString()}</small>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
