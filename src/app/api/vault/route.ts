import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { ensureSchema, sql } from "@/lib/db";

export const runtime = "nodejs";
export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  await ensureSchema();
  const rows = await sql`SELECT salt, iv, ciphertext FROM hp_vaults WHERE user_id = ${userId} LIMIT 1`;
  if (!rows.length) return NextResponse.json({ error: "Vault not found." }, { status: 404 });
  return NextResponse.json(rows[0]);
}
export async function PUT(request: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const data = await request.json();
  if (![data.salt, data.iv, data.ciphertext].every((v: unknown) => typeof v === "string" && v.length > 0) || data.ciphertext.length > 1_000_000) return NextResponse.json({ error: "Invalid encrypted vault payload." }, { status: 400 });
  await ensureSchema();
  await sql`UPDATE hp_vaults SET salt = ${data.salt}, iv = ${data.iv}, ciphertext = ${data.ciphertext}, updated_at = NOW() WHERE user_id = ${userId}`;
  return NextResponse.json({ message: "Encrypted vault saved." });
}
