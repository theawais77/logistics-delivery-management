import { z } from "zod";

export const roleSchema = z.enum(["admin", "staff", "driver", "customer"]);

export const registerSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: roleSchema.default("customer")
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export const shipmentSchema = z.object({
  senderName: z.string().min(2),
  senderPhone: z.string().min(5),
  receiverName: z.string().min(2),
  receiverPhone: z.string().min(5),
  receiverAddress: z.string().min(5),
  originHubId: z.coerce.number().int().positive(),
  destinationHubId: z.coerce.number().int().positive(),
  weightKg: z.coerce.number().positive(),
  serviceType: z.enum(["standard", "express", "overnight"]),
  paymentMethod: z.enum(["prepaid", "cod"]),
  amount: z.coerce.number().min(0)
});

export const statusSchema = z.object({
  status: z.enum([
    "created",
    "assigned",
    "picked_up",
    "in_transit",
    "arrived_at_hub",
    "out_for_delivery",
    "delivered",
    "cancelled",
    "delayed"
  ]),
  location: z.string().min(2),
  notes: z.string().optional().default("")
});

export const assignmentSchema = z.object({
  shipmentId: z.coerce.number().int().positive(),
  driverId: z.coerce.number().int().positive(),
  vehicleId: z.coerce.number().int().positive()
});
