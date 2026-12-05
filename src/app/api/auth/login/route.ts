import { NextResponse } from "next/server";
import { ensureSchema, sql } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";
import { checkBot } from "@/lib/bot-check";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const data = await request.json();
    const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
    const password = typeof data.password === "string" ? data.password : "";
    if (!email || !password) return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    if (!await checkBot(data.turnstileToken, ip)) return NextResponse.json({ error: "Please complete the bot check and try again." }, { status: 400 });
    await ensureSchema();
    const rows = await sql`SELECT id, password_hash, verified_at FROM hp_users WHERE email = ${email} LIMIT 1`;
    const user = rows[0] as { id: string; password_hash: string; verified_at: string | null } | undefined;
    if (!user || !await verifyPassword(password, user.password_hash)) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    if (!user.verified_at) return NextResponse.json({ error: "Verify your email before signing in." }, { status: 403 });
    await createSession(user.id);
    return NextResponse.json({ message: "Signed in." });
  } catch (error) {
    console.error("Sign in failed", error);
    return NextResponse.json({ error: "Sign in is temporarily unavailable." }, { status: 500 });
  }
}
