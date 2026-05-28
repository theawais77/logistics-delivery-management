"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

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

  return (
    <div className="grid">
      <section className="card">
        <h2>{shipment.tracking_number}</h2>
        <p>
          <span className="status">{shipment.status}</span>
        </p>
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
        <h2>Update Status</h2>
        <label>
          Status
          <select name="status" defaultValue={shipment.status}>
            <option value="picked_up">Picked up</option>
            <option value="in_transit">In transit</option>
            <option value="arrived_at_hub">Arrived at hub</option>
            <option value="out_for_delivery">Out for delivery</option>
            <option value="delivered">Delivered</option>
            <option value="delayed">Delayed</option>
            <option value="cancelled">Cancelled</option>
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
      </form>
      <section className="card">
        <h2>Tracking History</h2>
        <ul className="timeline">
          {events.map((item) => (
            <li key={item.id}>
              <strong>{item.status}</strong>
              <p>{item.location}</p>
              <p className="muted">{item.notes}</p>
              <small>{new Date(item.event_time).toLocaleString()}</small>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
