"use client";
import { useEffect, useRef } from "react";

declare global { interface Window { turnstile?: { render: (el: HTMLElement, options: Record<string, unknown>) => string; remove: (id: string) => void; reset: (id: string) => void }; onTurnstileLoad?: () => void } }
export function Turnstile({ onVerify }: { onVerify: (token: string) => void }) {
  const mount = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  useEffect(() => {
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    if (!siteKey || !mount.current) return;
    const render = () => {
      if (!mount.current || !window.turnstile || widget.current) return;
      widget.current = window.turnstile.render(mount.current, { sitekey: siteKey, theme: "light", callback: (token: string) => onVerify(token), "expired-callback": () => onVerify("") });
    };
    window.onTurnstileLoad = render;
    const script = document.querySelector<HTMLScriptElement>("#cf-turnstile");
    if (window.turnstile) render();
    else if (!script) { const el = document.createElement("script"); el.id = "cf-turnstile"; el.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad&render=explicit"; el.async = true; el.defer = true; document.head.appendChild(el); }
    else script.addEventListener("load", render);
    return () => { if (widget.current && window.turnstile) window.turnstile.remove(widget.current); widget.current = null; };
  }, [onVerify]);
  if (!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) return <p className="form-note">Bot check needs a Cloudflare Turnstile site key to be configured.</p>;
  return <div className="turnstile" ref={mount} />;
}
