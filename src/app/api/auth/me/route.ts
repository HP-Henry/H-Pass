import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { ensureSchema, sql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  try {
    await ensureSchema();
    const rows = await sql`SELECT email, created_at, verified_at FROM hp_users WHERE id = ${userId} LIMIT 1`;
    if (!rows.length) return NextResponse.json({ error: "Account not found." }, { status: 404 });
    const user = rows[0] as { email: string; created_at: string; verified_at: string | null };
    return NextResponse.json({ email: user.email, createdAt: user.created_at, verified: Boolean(user.verified_at) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Account lookup failed", error);
    return NextResponse.json({ error: "Account details are temporarily unavailable." }, { status: 500 });
  }
}
