"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Shipment = {
  id: string;
  tracking_number: string;
  receiver_name: string;
  status: string;
};

type Driver = {
  id: string;
  full_name: string;
  home_hub: string;
};

type Vehicle = {
  id: string;
  registration_number: string;
  vehicle_type: string;
};

export function AssignmentClient() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [shipmentId, setShipmentId] = useState("");
  const [driverId, setDriverId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    const [shipmentRes, referenceRes] = await Promise.all([
      fetch("/api/shipments?status=created"),
      fetch("/api/reference")
    ]);
    const shipmentBody = (await shipmentRes.json()) as { shipments: Shipment[] };
    const referenceBody = (await referenceRes.json()) as { drivers: Driver[]; vehicles: Vehicle[] };
    const nextShipments = shipmentBody.shipments ?? [];
    const nextDrivers = referenceBody.drivers ?? [];
    const nextVehicles = referenceBody.vehicles ?? [];
    setShipments(nextShipments);
    setDrivers(nextDrivers);
    setVehicles(nextVehicles);
    setShipmentId(nextShipments[0]?.id ?? "");
    setDriverId(nextDrivers[0]?.id ?? "");
    setVehicleId(nextVehicles[0]?.id ?? "");
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  const selectedShipment = useMemo(
    () => shipments.find((item) => item.id === shipmentId),
    [shipments, shipmentId]
  );
  const selectedDriver = useMemo(
    () => drivers.find((item) => item.id === driverId),
    [drivers, driverId]
  );
  const selectedVehicle = useMemo(
    () => vehicles.find((item) => item.id === vehicleId),
    [vehicles, vehicleId]
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    const response = await fetch("/api/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shipmentId, driverId, vehicleId })
    });
    const body = (await response.json()) as { error?: string };
    setSubmitting(false);
    if (!response.ok) {
      setError(body.error ?? "Assignment failed.");
      return;
    }
    setMessage("Shipment assigned using row locks and a transaction.");
    await load();
  }

  return (
    <div className="dispatch-layout">
      <form className="form dispatch-form" onSubmit={submit}>
        <div className="section-head">
          <div>
            <h2>Dispatch board</h2>
            <p className="muted">Pick a shipment, driver, and vehicle, then commit the assignment transaction.</p>
          </div>
          <span className="status status-created">{shipments.length} assignable</span>
        </div>

        {loading ? (
          <p className="muted">Loading dispatch resources...</p>
        ) : (
          <>
            <label>
              Shipment
              <select name="shipmentId" value={shipmentId} onChange={(event) => setShipmentId(event.target.value)} required>
                {shipments.map((shipment) => (
                  <option key={shipment.id} value={shipment.id}>
                    {shipment.tracking_number} - {shipment.receiver_name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Driver
              <select name="driverId" value={driverId} onChange={(event) => setDriverId(event.target.value)} required>
                {drivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.full_name} - {driver.home_hub}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Vehicle
              <select name="vehicleId" value={vehicleId} onChange={(event) => setVehicleId(event.target.value)} required>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.registration_number} - {vehicle.vehicle_type}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}

        {message && <p className="notice ok">{message}</p>}
        {error && <p className="notice error">{error}</p>}
        <button type="submit" disabled={loading || submitting || !shipmentId || !driverId || !vehicleId}>
          {submitting ? "Assigning..." : "Assign with SELECT FOR UPDATE"}
        </button>
      </form>

      <section className="dispatch-preview">
        <article className="card selection-card">
          <span className="eyebrow">Selected shipment</span>
          <h3>{selectedShipment?.tracking_number ?? "No shipment"}</h3>
          <p className="muted">{selectedShipment?.receiver_name ?? "Create a shipment first."}</p>
        </article>
        <article className="card selection-card">
          <span className="eyebrow">Selected driver</span>
          <h3>{selectedDriver?.full_name ?? "No driver"}</h3>
          <p className="muted">{selectedDriver?.home_hub ?? "Seed or register a driver."}</p>
        </article>
        <article className="card selection-card">
          <span className="eyebrow">Selected vehicle</span>
          <h3>{selectedVehicle?.registration_number ?? "No vehicle"}</h3>
          <p className="muted">{selectedVehicle?.vehicle_type ?? "Seed vehicles first."}</p>
        </article>
        <article className="card db-explain-panel">
          <span className="eyebrow">Concurrency control</span>
          <h2>Why this is not a simple update</h2>
          <p className="muted">
            The API starts a transaction, locks the shipment row with SELECT FOR UPDATE, verifies it
            is still assignable, inserts the assignment, updates status, and commits.
          </p>
        </article>
      </section>
    </div>
  );
}
