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

  useEffect(() => {
    fetch("/api/reference")
      .then((res) => res.json())
      .then((body: { hubs: Hub[] }) => setHubs(body.hubs ?? []))
      .catch(() => setError("Could not load hubs."));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());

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
  }

  return (
    <form className="form" onSubmit={submit}>
      <div className="form-grid">
        <label>
          Sender name
          <input name="senderName" required />
        </label>
        <label>
          Sender phone
          <input name="senderPhone" required />
        </label>
        <label>
          Receiver name
          <input name="receiverName" required />
        </label>
        <label>
          Receiver phone
          <input name="receiverPhone" required />
        </label>
      </div>
      <label>
        Receiver address
        <textarea name="receiverAddress" required />
      </label>
      <div className="form-grid">
        <label>
          Origin hub
          <select name="originHubId" required>
            {hubs.map((hub) => (
              <option key={hub.id} value={hub.id}>
                {hub.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Destination hub
          <select name="destinationHubId" required>
            {hubs.map((hub) => (
              <option key={hub.id} value={hub.id}>
                {hub.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Weight kg
          <input name="weightKg" type="number" step="0.1" min="0.1" required />
        </label>
        <label>
          Service
          <select name="serviceType" defaultValue="standard">
            <option value="standard">Standard</option>
            <option value="express">Express</option>
            <option value="overnight">Overnight</option>
          </select>
        </label>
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
      {error && <p className="notice error">{error}</p>}
      <button type="submit">Create shipment transaction</button>
    </form>
  );
}
