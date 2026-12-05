import { NextResponse } from "next/server";
import { ensureSchema, sql } from "@/lib/db";
import { hashPassword, hashToken } from "@/lib/auth";
import { checkBot } from "@/lib/bot-check";
import { randomBytes, randomUUID } from "node:crypto";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const data = await request.json();
    const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
    const password = typeof data.password === "string" ? data.password : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 200 || typeof data.salt !== "string" || typeof data.iv !== "string" || typeof data.ciphertext !== "string") {
      return NextResponse.json({ error: "Check your details. Use a valid email and a login password of at least 12 characters." }, { status: 400 });
    }
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    if (!await checkBot(data.turnstileToken, ip)) return NextResponse.json({ error: "Please complete the bot check and try again." }, { status: 400 });
    await ensureSchema();
    const id = randomUUID();
    const passwordHash = await hashPassword(password);
    const inserted = await sql`INSERT INTO hp_users (id, email, password_hash) VALUES (${id}, ${email}, ${passwordHash}) ON CONFLICT (email) DO NOTHING RETURNING id`;
    if (!inserted.length) return NextResponse.json({ error: "That email may already be registered. Try signing in instead." }, { status: 409 });
    await sql`INSERT INTO hp_vaults (user_id, salt, iv, ciphertext) VALUES (${id}, ${data.salt}, ${data.iv}, ${data.ciphertext})`;
    const rawToken = randomBytes(32).toString("base64url");
    await sql`INSERT INTO hp_verification_tokens (token_hash, user_id, expires_at) VALUES (${hashToken(rawToken)}, ${id}, NOW() + INTERVAL '30 minutes')`;
    const appUrl = process.env.APP_URL;
    if (!appUrl || !process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) throw new Error("Email configuration is incomplete");
    const verifyUrl = `${appUrl.replace(/\/$/, "")}/verify?token=${encodeURIComponent(rawToken)}`;
    const mail = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [email], subject: "Verify your H-Pass email", html: `<p>Confirm your email to activate H-Pass.</p><p><a href="${verifyUrl}">Verify email address</a></p><p>This link expires in 30 minutes. If you did not create an account, ignore this email.</p>` }) });
    if (!mail.ok) throw new Error("Email could not be sent");
    return NextResponse.json({ message: "Check your inbox for a verification link." }, { status: 201 });
  } catch (error) {
    console.error("Registration failed", error);
    return NextResponse.json({ error: "We couldn't create your account. Check deployment configuration and try again." }, { status: 500 });
  }
}
