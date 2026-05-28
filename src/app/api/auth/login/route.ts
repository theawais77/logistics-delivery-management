import { NextResponse } from "next/server";
import { setAuthCookie, signToken, verifyPassword } from "@/lib/auth";
import { query } from "@/lib/db";
import { jsonError, handleRouteError } from "@/lib/http";
import { loginSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const input = loginSchema.parse(await request.json());
    const result = await query<{
      id: string;
      full_name: string;
      email: string;
      role: "admin" | "staff" | "driver" | "customer";
      password_hash: string;
    }>(
      `SELECT id, full_name, email, role, password_hash
       FROM users
       WHERE email = $1`,
      [input.email.toLowerCase()]
    );

    const row = result.rows[0];
    if (!row || !(await verifyPassword(input.password, row.password_hash))) {
      return jsonError("Invalid email or password.", 401);
    }

    const user = {
      id: Number(row.id),
      fullName: row.full_name,
      email: row.email,
      role: row.role
    };
    await setAuthCookie(signToken(user));
    return NextResponse.json({ user });
  } catch (error) {
    return handleRouteError(error);
  }
}
