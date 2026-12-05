# H-Pass

A Next.js password-vault starter for Vercel, using Neon Postgres, Cloudflare Turnstile and Resend email verification.

## Security model

- Vault entries are encrypted in the browser with Web Crypto (PBKDF2-SHA-256, 600,000 iterations; AES-256-GCM) before upload. The vault passphrase is separate from the account password and is never sent to the server.
- Neon stores only the encrypted vault blob, its non-secret salt/IV, user email, and a scrypt hash of the account password. Verification tokens are stored as SHA-256 hashes and expire after 30 minutes.
- HTTPS is required in production. The session cookie is HTTP-only, SameSite=Lax, and Secure in production.

This is an early-stage starter, not an independently audited password manager. It does not yet include recovery, rate limiting, breached-password checks, MFA, audit logging, or a full threat-model review. A lost vault passphrase cannot be recovered. Review and test the implementation and add rate limiting before handling real credentials.

## Run locally

1. Install Node.js 20+ and run `npm install`.
2. Copy `.env.example` to `.env.local` and fill in Neon, Resend, and Turnstile values. Use Cloudflare's test keys for local UI development; the API intentionally rejects requests without a valid Turnstile token.
3. Set `APP_URL=http://localhost:3000`, configure a verified sender in Resend, and run `npm run dev`.
4. Neon tables are created automatically on the first API request.

## Deploy to Vercel

Import this repository into Vercel and add every variable from `.env.example` in Project Settings → Environment Variables. Set `APP_URL` to the production HTTPS origin, use a Neon connection string, a strong random `SESSION_SECRET` (at least 32 bytes), a Resend-verified `EMAIL_FROM`, and Turnstile production site/secret keys. Redeploy after setting environment variables. Ensure the Turnstile site key allows your production hostname.

## Important

The Neon integration is configured through `DATABASE_URL`; this repository does not have access to your Neon account or credentials. Never commit `.env.local` or production secrets. For a production password manager, arrange an independent security review and threat model before storing real credentials.
