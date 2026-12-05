import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
export const sql = neon(process.env.DATABASE_URL);

let schemaReady: Promise<void> | undefined;
export function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS hp_users (
        id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
        verified_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS hp_verification_tokens (
        token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES hp_users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL
      )`;
      await sql`CREATE TABLE IF NOT EXISTS hp_vaults (
        user_id TEXT PRIMARY KEY REFERENCES hp_users(id) ON DELETE CASCADE,
        salt TEXT NOT NULL, iv TEXT NOT NULL, ciphertext TEXT NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
    })().catch((error) => { schemaReady = undefined; throw error; });
  }
  return schemaReady;
}
