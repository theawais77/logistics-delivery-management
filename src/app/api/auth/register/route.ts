import { NextResponse } from "next/server";
import { hashPassword, setAuthCookie, signToken } from "@/lib/auth";
import { query } from "@/lib/db";
import { handleRouteError } from "@/lib/http";
import { registerSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const input = registerSchema.parse(await request.json());
    const passwordHash = await hashPassword(input.password);

    const result = await query<{
      id: string;
      full_name: string;
      email: string;
      role: "admin" | "staff" | "driver" | "customer";
    }>(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email, role`,
      [input.fullName, input.email.toLowerCase(), passwordHash, input.role]
    );

    const user = {
      id: Number(result.rows[0].id),
      fullName: result.rows[0].full_name,
      email: result.rows[0].email,
      role: result.rows[0].role
    };
    await setAuthCookie(signToken(user));
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
