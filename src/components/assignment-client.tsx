"use client";

import { FormEvent, useEffect, useState } from "react";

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
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const [shipmentRes, referenceRes] = await Promise.all([
      fetch("/api/shipments?status=created"),
      fetch("/api/reference")
    ]);
    const shipmentBody = (await shipmentRes.json()) as { shipments: Shipment[] };
    const referenceBody = (await referenceRes.json()) as { drivers: Driver[]; vehicles: Vehicle[] };
    setShipments(shipmentBody.shipments ?? []);
    setDrivers(referenceBody.drivers ?? []);
    setVehicles(referenceBody.vehicles ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries()))
    });
    const body = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? "Assignment failed.");
      return;
    }
    setMessage("Shipment assigned using row locks and a transaction.");
    await load();
  }

  return (
    <form className="form" onSubmit={submit}>
      <label>
        Shipment
        <select name="shipmentId" required>
          {shipments.map((shipment) => (
            <option key={shipment.id} value={shipment.id}>
              {shipment.tracking_number} - {shipment.receiver_name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Driver
        <select name="driverId" required>
          {drivers.map((driver) => (
            <option key={driver.id} value={driver.id}>
              {driver.full_name} - {driver.home_hub}
            </option>
          ))}
        </select>
      </label>
      <label>
        Vehicle
        <select name="vehicleId" required>
          {vehicles.map((vehicle) => (
            <option key={vehicle.id} value={vehicle.id}>
              {vehicle.registration_number} - {vehicle.vehicle_type}
            </option>
          ))}
        </select>
      </label>
      {message && <p className="notice ok">{message}</p>}
      {error && <p className="notice error">{error}</p>}
      <button type="submit">Assign with SELECT FOR UPDATE</button>
    </form>
  );
}
