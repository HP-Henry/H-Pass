import { NextResponse } from "next/server";
import { ensureSchema, sql } from "@/lib/db";
import { hashToken } from "@/lib/auth";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const { token } = await request.json();
    if (typeof token !== "string" || token.length < 30) return NextResponse.json({ error: "Invalid or expired verification link." }, { status: 400 });
    await ensureSchema();
    const rows = await sql`DELETE FROM hp_verification_tokens WHERE token_hash = ${hashToken(token)} AND expires_at > NOW() RETURNING user_id`;
    if (!rows.length) return NextResponse.json({ error: "This link is invalid or has expired. Please register again." }, { status: 400 });
    const userId = rows[0].user_id as string;
    await sql`UPDATE hp_users SET verified_at = NOW() WHERE id = ${userId}`;
    return NextResponse.json({ message: "Email verified. You can now sign in." });
  } catch (error) {
    console.error("Verification failed", error);
    return NextResponse.json({ error: "Email verification failed. Please try again." }, { status: 500 });
  }
}
