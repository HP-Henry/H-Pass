"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

export default function VerifyClient() {
  const params = useSearchParams();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function verify() {
    setBusy(true);
    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: params.get("token") }),
      });
      const result = await response.json();
      setMessage(response.ok ? "Email verified. You can now sign in." : result.error);
    } catch {
      setMessage("Verification failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="account-shell">
      <section className="account-card verify-card">
        <span className="brand-mark">H</span>
        <p className="eyebrow"><i /> ONE LAST STEP</p>
        <h1>Verify your<br /><span>email address.</span></h1>
        <p className="account-intro">Confirm this address to activate your H-Pass account. The link expires after 30 minutes.</p>
        {message ? (
          <p className="alert success">{message}</p>
        ) : (
          <button className="button primary submit" disabled={!params.get("token") || busy} onClick={verify}>
            {busy ? "Verifying…" : "Verify email address →"}
          </button>
        )}
        <a className="text-link" href="/account?mode=login">Go to sign in →</a>
      </section>
    </main>
  );
}
