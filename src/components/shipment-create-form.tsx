"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Hub = {
  id: string;
  name: string;
  city: string;
};

export function ShipmentCreateForm() {
  const router = useRouter();
  const [hubs, setHubs] = useState<Hub[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/reference")
      .then((res) => res.json())
      .then((body: { hubs: Hub[] }) => setHubs(body.hubs ?? []))
      .catch(() => setError("Could not load hubs."));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());

    try {
      const response = await fetch("/api/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const body = (await response.json()) as { shipment?: { tracking_number: string }; error?: string };
      if (!response.ok || !body.shipment) {
        setError(body.error ?? "Could not create shipment.");
        return;
      }

      router.push(`/shipments/${body.shipment.tracking_number}`);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="booking-layout">
      <form className="form booking-form" onSubmit={submit}>
        <section className="form-section">
          <div className="step-label-pill">Step 1</div>
          <h2>Sender and receiver</h2>
          <p className="muted hint">Capture the parcel parties before selecting the route.</p>
          <div className="form-grid">
            <label>
              Sender name
              <input name="senderName" required placeholder="Customer One" />
            </label>
            <label>
              Sender phone
              <input name="senderPhone" required placeholder="+92-300-0000000" />
            </label>
            <label>
              Receiver name
              <input name="receiverName" required placeholder="Receiver name" />
            </label>
            <label>
              Receiver phone
              <input name="receiverPhone" required placeholder="+92-321-0000000" />
            </label>
          </div>
          <label>
            Receiver address
            <textarea name="receiverAddress" required placeholder="House, street, city" />
          </label>
        </section>

        <section className="form-section">
          <div className="step-label-pill">Step 2</div>
          <h2>Route and service</h2>
          <p className="muted hint">Origin and destination hubs are stored as foreign keys.</p>
          <div className="form-grid">
            <label>
              Origin hub
              <select name="originHubId" required>
                {hubs.map((hub) => (
                  <option key={hub.id} value={hub.id}>
                    {hub.name} - {hub.city}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Destination hub
              <select name="destinationHubId" required>
                {hubs.map((hub) => (
                  <option key={hub.id} value={hub.id}>
                    {hub.name} - {hub.city}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Weight kg
              <input name="weightKg" type="number" step="0.1" min="0.1" required placeholder="2.5" />
            </label>
            <label>
              Service
              <select name="serviceType" defaultValue="standard">
                <option value="standard">Standard</option>
                <option value="express">Express</option>
                <option value="overnight">Overnight</option>
              </select>
            </label>
          </div>
        </section>

        <section className="form-section">
          <div className="step-label-pill">Step 3</div>
          <h2>Payment and commit</h2>
          <p className="muted hint">The backend inserts shipment, payment, and first tracking event atomically.</p>
          <div className="form-grid">
            <label>
              Payment
              <select name="paymentMethod" defaultValue="cod">
                <option value="cod">COD</option>
                <option value="prepaid">Prepaid</option>
              </select>
            </label>
            <label>
              Amount
              <input name="amount" type="number" min="0" defaultValue="1000" required />
            </label>
          </div>
        </section>

        {error && <p className="notice error">{error}</p>}
        <button type="submit" disabled={loading}>
          {loading ? "Creating..." : "Create shipment transaction"}
        </button>
      </form>

      <aside className="card db-explain-panel">
        <span className="eyebrow">Database workflow</span>
        <h2>What happens on submit?</h2>
        <ol className="demo-path">
          <li>Insert row in `shipments` with a generated tracking number.</li>
          <li>Insert one matching row in `payments`.</li>
          <li>Insert first row in `shipment_events`.</li>
          <li>Commit all three rows, or rollback if any step fails.</li>
        </ol>
        <p className="notice ok">ADBMS concept: ACID transaction and referential integrity.</p>
      </aside>
    </div>
  );
}
