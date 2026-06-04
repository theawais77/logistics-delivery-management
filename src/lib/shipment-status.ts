export type ShipmentStatus =
  | "created"
  | "assigned"
  | "picked_up"
  | "in_transit"
  | "arrived_at_hub"
  | "out_for_delivery"
  | "delivered"
  | "delayed"
  | "cancelled";

// Allowed next states per current state. Mirrors the DB trigger in
// src/sql/status_state_machine.sql — keep both in sync.
export const STATUS_TRANSITIONS: Record<ShipmentStatus, ShipmentStatus[]> = {
  created: ["assigned", "cancelled"],
  assigned: ["picked_up", "cancelled"],
  picked_up: ["in_transit", "delayed", "cancelled"],
  in_transit: ["arrived_at_hub", "delayed", "cancelled"],
  arrived_at_hub: ["out_for_delivery", "in_transit", "delayed", "cancelled"],
  out_for_delivery: ["delivered", "delayed", "cancelled"],
  delayed: ["in_transit", "out_for_delivery", "cancelled"],
  delivered: [],
  cancelled: []
};

export const STATUS_LABELS: Record<ShipmentStatus, string> = {
  created: "Created",
  assigned: "Assigned",
  picked_up: "Picked up",
  in_transit: "In transit",
  arrived_at_hub: "Arrived at hub",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  delayed: "Delayed",
  cancelled: "Cancelled"
};

export function nextStatuses(current: string): ShipmentStatus[] {
  return STATUS_TRANSITIONS[current as ShipmentStatus] ?? [];
}

export function canTransition(from: string, to: string): boolean {
  return nextStatuses(from).includes(to as ShipmentStatus);
}
