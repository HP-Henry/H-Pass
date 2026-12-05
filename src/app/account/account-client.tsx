"use client";
import { FormEvent, useCallback, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Turnstile } from "@/components/turnstile";
import { encryptVault, newSalt } from "@/lib/vault-crypto";

export default function AccountPage() {
  const search = useSearchParams();
  const router = useRouter();
  const [mode, setMode] = useState(search.get("mode") === "login" ? "login" : "register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [master, setMaster] = useState("");
  const [botToken, setBotToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const onVerify = useCallback((token: string) => setBotToken(token), []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      let body: Record<string, string> = { email, password, turnstileToken: botToken };
      if (mode === "register") {
        if (master.length < 12) throw new Error("Your vault passphrase must be at least 12 characters.");
        const salt = newSalt();
        body = { ...body, ...await encryptVault(master, salt, []) };
      }
      const response = await fetch(`/api/auth/${mode === "register" ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Something went wrong.");
      if (mode === "login") router.push("/vault");
      else {
        setMessage(result.message);
        setPassword("");
        setMaster("");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="account-shell">
    <Link className="brand account-brand" href="/"><span className="brand-mark">H</span> H-Pass</Link>
    <section className="account-card">
      <Link className="back-link" href="/">← Back home</Link>
      <p className="eyebrow"><i /> A BETTER KIND OF PASSWORD MANAGER</p>
      <h1>{mode === "register" ? "Make room for" : "Welcome back"}<br /><span>{mode === "register" ? "peace of mind." : "your passwords."}</span></h1>
      <p className="account-intro">{mode === "register" ? "Create an account and choose a separate vault passphrase. Your vault passphrase never leaves this device." : "Sign in to your account, then unlock your vault with your private passphrase."}</p>
      <div className="tabs">
        <button type="button" className={mode === "register" ? "active" : ""} onClick={() => { setMode("register"); setError(""); setMessage(""); }}>Create account</button>
        <button type="button" className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError(""); setMessage(""); }}>Sign in</button>
      </div>
      <form onSubmit={submit} className="form">
        <label>Email address<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
        <label>Account password<input type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} minLength={12} required value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 12 characters" /></label>
        {mode === "register" && <label>Vault passphrase<input type="password" autoComplete="new-password" minLength={12} required value={master} onChange={e => setMaster(e.target.value)} placeholder="A different, memorable phrase" /><small>Keep this safe: it cannot be reset, and we never receive it.</small></label>}
        <Turnstile onVerify={onVerify} />
        {error && <p className="alert error">{error}</p>}
        {message && <p className="alert success">{message}</p>}
        <button className="button primary submit" disabled={busy || !botToken}>{busy ? "One moment…" : mode === "register" ? "Create secure account" : "Sign in securely"}<span>→</span></button>
      </form>
      <p className="legal-note">Your account password and vault passphrase are separate. Never reuse a password you use elsewhere.</p>
    </section>
    <p className="account-foot">256-bit encryption · Email verification · Cloud sync</p>
  </main>;
}
