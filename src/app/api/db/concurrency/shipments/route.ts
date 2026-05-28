import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  const result = await query<{ id: number; tracking_number: string; status: string }>(
    `SELECT id, tracking_number, status
       FROM shipments
       ORDER BY id ASC
       LIMIT 25`
  );
  return NextResponse.json({ shipments: result.rows });
}
