export type VaultItem = { id: string; title: string; username?: string; password?: string; url?: string; notes?: string; type?: string; [key: string]: unknown };
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (value: string) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
export function newSalt() { return toBase64(crypto.getRandomValues(new Uint8Array(16))); }
async function derive(passphrase: string, salt: string) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: fromBase64(salt), iterations: 600_000, hash: "SHA-256" }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export async function encryptVault(passphrase: string, salt: string, items: VaultItem[]) {
  const key = await derive(passphrase, salt);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(JSON.stringify(items)));
  return { salt, iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(ciphertext)) };
}
export async function decryptVault(passphrase: string, data: { salt: string; iv: string; ciphertext: string }): Promise<VaultItem[]> {
  const key = await derive(passphrase, data.salt);
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(data.iv) }, key, fromBase64(data.ciphertext));
  const parsed: unknown = JSON.parse(decoder.decode(plaintext));
  if (!Array.isArray(parsed)) throw new Error("Vault data is invalid.");
  return parsed as VaultItem[];
}
