"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type Shipment = {
  id: string;
  tracking_number: string;
  receiver_name: string;
  receiver_address: string;
  status: string;
  service_type: string;
  origin_hub: string;
  destination_hub: string;
  expected_delivery_date: string;
  payment_method: string;
  amount: string;
  payment_status: string;
};

export function ShipmentsClient() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [error, setError] = useState("");

  async function load(query = "") {
    setError("");
    const response = await fetch(`/api/shipments${query}`);
    if (!response.ok) {
      const body = (await response.json()) as { error?: string };
      setError(body.error ?? "Could not load shipments.");
      return;
    }
    const body = (await response.json()) as { shipments: Shipment[] };
    setShipments(body.shipments);
  }

  useEffect(() => {
    void load();
  }, []);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    const searchText = String(form.get("search") ?? "").trim();
    const status = String(form.get("status") ?? "").trim();
    if (searchText) params.set("search", searchText);
    if (status) params.set("status", status);
    void load(params.toString() ? `?${params}` : "");
  }

  return (
    <section className="card">
      <form className="filters" onSubmit={search}>
        <input name="search" placeholder="Tracking number or receiver" />
        <select name="status" defaultValue="">
          <option value="">All statuses</option>
          <option value="created">Created</option>
          <option value="assigned">Assigned</option>
          <option value="in_transit">In transit</option>
          <option value="delayed">Delayed</option>
          <option value="delivered">Delivered</option>
        </select>
        <button type="submit">Search</button>
        <Link className="button secondary" href="/shipments/new">
          New shipment
        </Link>
      </form>
      {error && <p className="notice error">{error}</p>}
      <table>
        <thead>
          <tr>
            <th>Tracking</th>
            <th>Receiver</th>
            <th>Route</th>
            <th>Status</th>
            <th>Payment</th>
          </tr>
        </thead>
        <tbody>
          {shipments.map((shipment) => (
            <tr key={shipment.id}>
              <td>
                <Link href={`/shipments/${shipment.tracking_number}`}>
                  {shipment.tracking_number}
                </Link>
              </td>
              <td>
                <strong>{shipment.receiver_name}</strong>
                <br />
                <span className="muted">{shipment.receiver_address}</span>
              </td>
              <td>
                {shipment.origin_hub} to {shipment.destination_hub}
              </td>
              <td>
                <span className={`status status-${shipment.status}`}>
                  {shipment.status.replace(/_/g, " ")}
                </span>
              </td>
              <td>
                {shipment.payment_method} / {shipment.payment_status}
                <br />
                <span className="muted">Rs. {shipment.amount}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
