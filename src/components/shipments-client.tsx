"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { STATUS_LABELS, type ShipmentStatus } from "@/lib/shipment-status";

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

const statusTabs: Array<{ value: "" | ShipmentStatus; label: string }> = [
  { value: "", label: "All" },
  { value: "created", label: "Created" },
  { value: "assigned", label: "Assigned" },
  { value: "in_transit", label: "In transit" },
  { value: "delayed", label: "Delayed" },
  { value: "delivered", label: "Delivered" }
];

export function ShipmentsClient() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState("");

  async function load(query = "") {
    setError("");
    setLoading(true);
    const response = await fetch(`/api/shipments${query}`);
    if (!response.ok) {
      const body = (await response.json()) as { error?: string };
      setError(body.error ?? "Could not load shipments.");
      setLoading(false);
      return;
    }
    const body = (await response.json()) as { shipments: Shipment[] };
    setShipments(body.shipments);
    setLoading(false);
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
    setActiveStatus(status);
    void load(params.toString() ? `?${params}` : "");
  }

  function filterByStatus(status: string) {
    setActiveStatus(status);
    void load(status ? `?status=${status}` : "");
  }

  const activeCount = shipments.filter((s) => !["delivered", "cancelled"].includes(s.status)).length;
  const delayedCount = shipments.filter((s) => s.status === "delayed").length;
  const codCount = shipments.filter((s) => s.payment_method === "cod" && s.payment_status === "pending").length;

  return (
    <div className="workflow-page">
      <section className="queue-summary">
        <article className="card mini-stat">
          <span className="muted">Loaded rows</span>
          <strong>{shipments.length}</strong>
        </article>
        <article className="card mini-stat">
          <span className="muted">Active</span>
          <strong>{activeCount}</strong>
        </article>
        <article className="card mini-stat">
          <span className="muted">Delayed</span>
          <strong>{delayedCount}</strong>
        </article>
        <article className="card mini-stat">
          <span className="muted">Pending COD</span>
          <strong>{codCount}</strong>
        </article>
      </section>

      <section className="card operations-card">
        <div className="section-head">
          <div>
            <h2>Operations queue</h2>
            <p className="muted">Filter shipments by lifecycle state, then open details or tracking.</p>
          </div>
          <Link className="button" href="/shipments/new">
            New shipment
          </Link>
        </div>

        <div className="status-tabs">
          {statusTabs.map((item) => (
            <button
              key={item.value}
              type="button"
              className={activeStatus === item.value ? "secondary status-tab active" : "secondary status-tab"}
              onClick={() => filterByStatus(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <form className="filters" onSubmit={search}>
          <input name="search" placeholder="Tracking number or receiver" />
          <select name="status" value={activeStatus} onChange={(event) => setActiveStatus(event.target.value)}>
            <option value="">All statuses</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button type="submit">Search</button>
        </form>

        {error && <p className="notice error">{error}</p>}
        {loading ? (
          <p className="muted">Loading shipments...</p>
        ) : shipments.length === 0 ? (
          <div className="empty-state">
            <h3>No shipments found</h3>
            <p className="muted">Create a shipment or clear filters to refill the operations queue.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Tracking</th>
                  <th>Receiver</th>
                  <th>Route</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {shipments.map((shipment) => (
                  <tr key={shipment.id}>
                    <td>
                      <Link className="table-link" href={`/shipments/${shipment.tracking_number}`}>
                        {shipment.tracking_number}
                      </Link>
                      <br />
                      <span className="muted">{shipment.service_type}</span>
                    </td>
                    <td>
                      <strong>{shipment.receiver_name}</strong>
                      <br />
                      <span className="muted">{shipment.receiver_address}</span>
                    </td>
                    <td>
                      <span>{shipment.origin_hub}</span>
                      <br />
                      <span className="muted">to {shipment.destination_hub}</span>
                    </td>
                    <td>
                      <span className={`status status-${shipment.status}`}>
                        {shipment.status.replace(/_/g, " ")}
                      </span>
                      <br />
                      <span className="muted">ETA {new Date(shipment.expected_delivery_date).toLocaleDateString()}</span>
                    </td>
                    <td>
                      {shipment.payment_method} / {shipment.payment_status}
                      <br />
                      <span className="muted">Rs. {shipment.amount}</span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <Link className="button secondary compact" href={`/shipments/${shipment.tracking_number}`}>
                          Detail
                        </Link>
                        <Link className="button secondary compact" href={`/track/${shipment.tracking_number}`}>
                          Map
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
