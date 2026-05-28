import { NextRequest, NextResponse } from "next/server";
import { createSession, destroySession, getSession } from "@/lib/concurrency";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { label?: string };
  const label = body.label === "B" ? "B" : "A";
  const existing = getSession(label);
  if (existing) {
    await destroySession(label);
  }
  const session = await createSession(label);
  return NextResponse.json({
    id: session.id,
    pid: session.pid,
    createdAt: session.createdAt
  });
}

export async function DELETE(req: NextRequest) {
  const url = new URL(req.url);
  const label = url.searchParams.get("label") === "B" ? "B" : "A";
  await destroySession(label);
  return NextResponse.json({ ok: true });
}
