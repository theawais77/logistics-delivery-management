import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { handleRouteError } from "@/lib/http";

export async function GET() {
  try {
    const result = await query<{ version: string }>("SELECT version()");
    return NextResponse.json({ version: result.rows[0].version });
  } catch (error) {
    return handleRouteError(error);
  }
}
