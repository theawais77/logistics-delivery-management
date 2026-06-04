"use client";

// Happy-path lifecycle, in order. Terminal/off-path states handled separately.
const FLOW = [
  { key: "created", label: "Created" },
  { key: "assigned", label: "Assigned" },
  { key: "picked_up", label: "Picked up" },
  { key: "in_transit", label: "In transit" },
  { key: "arrived_at_hub", label: "At hub" },
  { key: "out_for_delivery", label: "Out for delivery" },
  { key: "delivered", label: "Delivered" }
] as const;

export function ShipmentStepper({ status }: { status: string }) {
  // Off-path states: show a banner instead of forcing them onto the line.
  if (status === "cancelled" || status === "delayed") {
    return (
      <div className="stepper-wrap">
        <ol className="stepper" data-state={status}>
          {FLOW.map((step, i) => (
            <li key={step.key} className={i === 0 ? "step done" : "step idle"}>
              <span className="step-dot">{i === 0 ? "OK" : i + 1}</span>
              <span className="step-label">{step.label}</span>
            </li>
          ))}
        </ol>
        <p className={`stepper-banner ${status === "cancelled" ? "is-cancelled" : "is-delayed"}`}>
          {status === "cancelled" ? "This shipment was cancelled." : "This shipment is delayed."}
        </p>
      </div>
    );
  }

  const currentIndex = FLOW.findIndex((s) => s.key === status);
  const activeIndex = currentIndex === -1 ? 0 : currentIndex;

  return (
    <div className="stepper-wrap">
      <ol className="stepper">
        {FLOW.map((step, i) => {
          const state = i < activeIndex ? "done" : i === activeIndex ? "current" : "idle";
          return (
            <li key={step.key} className={`step ${state}`}>
              <span className="step-dot">{state === "done" ? "OK" : i + 1}</span>
              <span className="step-label">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
