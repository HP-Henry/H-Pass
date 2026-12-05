"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { decryptVault, encryptVault, type VaultItem } from "@/lib/vault-crypto";

type Kind = "password" | "website" | "contact" | "wifi" | "twofa";
type Item = VaultItem & { type: Kind; hint?: string; email?: string; phone?: string; network?: string; secret?: string; favorite?: boolean };
type EntryForm = { type: Kind; title: string; username: string; password: string; url: string; email: string; phone: string; network: string; secret: string; hint: string; notes: string };
const categories: { id: Kind; title: string; icon: string }[] = [
  { id: "password", title: "Passwords", icon: "🔑" }, { id: "website", title: "Web links", icon: "🌐" },
  { id: "contact", title: "Contacts", icon: "♧" }, { id: "wifi", title: "Wi-Fi", icon: "⌁" }, { id: "twofa", title: "Authenticators", icon: "◉" },
];
const emptyForm = (type: Kind = "password"): EntryForm => ({ type, title: "", username: "", password: "", url: "", email: "", phone: "", network: "", secret: "", hint: "", notes: "" });

export default function VaultDashboard() {
  const [remote, setRemote] = useState<{ salt: string; iv: string; ciphertext: string } | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [passphrase, setPassphrase] = useState("");
  const [unlockValue, setUnlockValue] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [settings, setSettings] = useState(false);
  const [modal, setModal] = useState(false);
  const [entry, setEntry] = useState<EntryForm>(emptyForm());
  const [editId, setEditId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<string[]>([]);
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [pipMood, setPipMood] = useState("☺");
  const [tipIndex, setTipIndex] = useState(0);
  const [theme, setTheme] = useState("navy");
  const [fontScale, setFontScale] = useState("standard");
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    fetch("/api/vault", { cache: "no-store" }).then(async response => {
      if (response.status === 401) { location.href = "/account?mode=login"; return; }
      if (!response.ok) throw new Error("Could not load encrypted vault.");
      setRemote(await response.json());
    }).catch(() => setError("Could not connect to your encrypted vault."));
    fetch("/api/auth/me", { cache: "no-store" }).then(async response => { if (response.ok) setEmail((await response.json()).email || ""); }).catch(() => {});
    try {
      const saved = JSON.parse(localStorage.getItem("hpass.ui.v1") || "{}");
      setTheme(saved.theme || "navy"); setFontScale(saved.fontScale || "standard"); setReduceMotion(Boolean(saved.reduceMotion));
    } catch { /* use defaults */ }
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("a11y-large-text", fontScale === "large");
    document.documentElement.classList.toggle("a11y-extra-large-text", fontScale === "larger");
    document.documentElement.classList.toggle("a11y-reduce-motion", reduceMotion);
    localStorage.setItem("hpass.ui.v1", JSON.stringify({ theme, fontScale, reduceMotion }));
    const palette: Record<string, [string,string,string]> = {
      navy: ["#eef3fb","#438bff","#14233b"], forest: ["#edf5ed","#43875d","#193b2c"], lavender: ["#f4f0fa","#8b62cb","#35244b"], ocean: ["#eaf5f8","#1689a5","#123948"], rose: ["#fcf0f3","#cc5f82","#482733"], dark: ["#111827","#438bff","#f1f5fb"], aurora: ["#172236","#8b75f7","#f1f4ff"], mint: ["#eaf7f2","#35a587","#1e4038"], sunset: ["#fff2e9","#e36b48","#49261f"], berry: ["#25152c","#d34f98","#fff0fa"],
    };
    const selected = palette[theme] || palette.navy;
    const root = document.documentElement;
    root.style.setProperty("--color-bg", selected[0]); root.style.setProperty("--color-primary", selected[1]); root.style.setProperty("--color-text", selected[2]);
  }, [theme, fontScale, reduceMotion]);

  async function unlock(event: FormEvent) {
    event.preventDefault(); if (!remote) return;
    setError("");
    try { setItems(await decryptVault(unlockValue, remote) as Item[]); setPassphrase(unlockValue); setUnlockValue(""); setUnlocked(true); }
    catch { setError("That passphrase did not unlock your vault."); }
  }
  async function save(nextItems: Item[]) {
    if (!remote || !passphrase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const encrypted = await encryptVault(passphrase, remote.salt, nextItems);
      const response = await fetch("/api/vault", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(encrypted) });
      if (!response.ok) throw new Error();
      setRemote(encrypted); setItems(nextItems); setMessage("Encrypted vault saved");
    } catch { setError("Save failed. Your changes are still on screen; please try again."); }
    finally { setBusy(false); }
  }
  function openNew(type: Kind = "password") { setEditId(null); setEntry(emptyForm(type)); setError(""); setModal(true); }
  function editItem(item: Item) {
    const next = emptyForm(item.type);
    for (const key of Object.keys(next) as (keyof EntryForm)[]) { const value = item[key]; if (typeof value === "string") next[key] = value; }
    setEditId(item.id); setEntry(next); setError(""); setModal(true);
  }
  async function submitEntry(event: FormEvent) {
    event.preventDefault();
    if (!entry.title.trim()) { setError("Enter a name for this item."); return; }
    if (entry.type === "website") { try { const url = new URL(entry.url); if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw Error(); } catch { setError("Enter a valid HTTP or HTTPS website address."); return; } }
    const saved = { ...entry, title: entry.title.trim(), id: editId || crypto.randomUUID() } as Item;
    await save(editId ? items.map(item => item.id === editId ? { ...saved, favorite: item.favorite } : item) : [saved, ...items]);
    setModal(false);
  }
  async function signOut() { await fetch("/api/auth/logout", { method: "POST" }); location.href = "/account?mode=login"; }
  const visibleItems = useMemo(() => items.filter(item => (filter === "all" || item.type === filter) && (!favoriteOnly || item.favorite) && `${item.title} ${item.username || ""} ${item.hint || ""} ${item.notes || ""} ${item.url || ""}`.toLowerCase().includes(query.toLowerCase())), [items, filter, favoriteOnly, query]);
  function exportVault() {
    const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, items }, null, 2)], { type: "application/json" })); link.download = "hpass-vault.json"; link.click(); URL.revokeObjectURL(link.href);
  }

  if (!unlocked) return <main className="unlock-screen"><section className="unlock-card"><Link className="original-brand" href="/"><span className="logo-tile">H</span> H/Pass</Link><p className="kicker">YOUR PERSONAL SPACE</p><h1>Welcome to your vault.</h1><p className="muted-copy">Your collection is encrypted before it reaches Neon. Unlock it with your private vault passphrase.</p><div className="secure-note">🔒 <span><strong>Encrypted by you.</strong> Your vault passphrase never leaves this device.</span></div><form onSubmit={unlock} className="original-form"><label>Vault passphrase<input type="password" autoComplete="current-password" minLength={12} required value={unlockValue} onChange={event => setUnlockValue(event.target.value)} placeholder="Your private vault passphrase" /></label>{error && <p className="notice error-notice">{error}</p>}<button className="primary-button" disabled={!remote}>{remote ? "Unlock my vault →" : "Connecting to your vault…"}</button></form><p className="small-note">Forgot your passphrase? It cannot be reset; only you can decrypt your vault.</p><button className="text-button" onClick={signOut}>Sign out</button></section></main>;

  const title = settings ? "Settings" : favoriteOnly ? "Favorites" : filter === "all" ? "All your items" : categories.find(category => category.id === filter)?.title || "Your vault";
  return <div className="dashboard">
    <aside className="sidebar"><Link className="original-brand" href="/"><span className="logo-tile">H</span> H/Pass</Link><div className="profile-chip"><span className="avatar">{(email[0] || "H").toUpperCase()}</span><div><strong>{email ? email.split("@")[0] : "H-Pass member"}</strong><small>{email}</small></div></div><p className="side-heading">YOUR VAULT</p><nav className="side-nav" aria-label="Vault navigation"><button className={!settings && filter === "all" && !favoriteOnly ? "side-link selected" : "side-link"} onClick={() => {setSettings(false);setFilter("all");setFavoriteOnly(false);}}><span>▦</span>All items<small>{items.length}</small></button>{categories.map(category => <button key={category.id} className={!settings && filter === category.id ? "side-link selected" : "side-link"} onClick={() => {setSettings(false);setFavoriteOnly(false);setFilter(category.id);}}><span>{category.icon}</span>{category.title}<small>{items.filter(item => item.type === category.id).length}</small></button>)}<button className={!settings && favoriteOnly ? "side-link selected" : "side-link"} onClick={() => {setSettings(false);setFavoriteOnly(true);setFilter("all");}}><span>★</span>Favorites</button><button className={settings ? "side-link selected settings-link" : "side-link settings-link"} onClick={() => setSettings(true)}><span>⚙</span>Settings &amp; account</button></nav><div className="sidebar-spacer"/><p className="encrypted-badge">🔐 <span><strong>Encrypted vault sync</strong><br/>Only ciphertext is saved to Neon.</span></p><button className="side-link signout" onClick={signOut}><span>↪</span>Sign out</button><p className="company-mark">H/P Incorporated</p></aside>
    <main className="workspace"><header className="workspace-header"><div><p className="kicker">YOUR PERSONAL SPACE</p><h1>{title}</h1></div><div className="header-actions"><span className="save-indicator">{busy ? "Saving…" : message || "● Vault unlocked"}</span>{!settings && <button className="primary-button add-button" onClick={() => openNew()}>＋ Add new item</button>}</div></header>{error && <p className="notice error-notice global-notice">{error}<button onClick={() => setError("")}>×</button></p>}
      {settings ? <section className="settings-grid"><article className="settings-card"><p className="kicker">PERSONALIZE</p><h2>Appearance</h2><p className="muted-copy">Choose a color scheme. Your selection stays on this device.</p><label>Color scheme<select value={theme} onChange={event => setTheme(event.target.value)}>{[["navy","Midnight blue"],["original","H/P Original"],["forest","Forest"],["lavender","Lavender"],["ocean","Ocean"],["sunset","Sunset"],["rose","Rose"],["mint","Mint"],["dark","Dark mode"],["aurora","Aurora"],["berry","Berry night"]].map(([value,label]) => <option value={value} key={value}>{label}</option>)}</select></label></article><article className="settings-card"><p className="kicker">ACCESSIBILITY</p><h2>Comfort &amp; feedback</h2><label>Text size<select value={fontScale} onChange={event => setFontScale(event.target.value)}><option value="standard">Standard</option><option value="large">Large</option><option value="larger">Extra large</option></select></label><label className="check-label"><input type="checkbox" checked={reduceMotion} onChange={event => setReduceMotion(event.target.checked)}/> Reduce animations</label></article><article className="settings-card"><p className="kicker">YOUR ACCOUNT</p><h2>Account details</h2><p><span>Email</span><strong>{email || "—"}</strong></p><p className="muted-copy">Email verification was completed during registration.</p><p className="muted-copy">Your account is stored in Neon. Your vault passphrase is never stored or sent to the server.</p></article><article className="settings-card"><p className="kicker">MOVE YOUR DATA</p><h2>Export &amp; import</h2><p className="muted-copy">Exports contain decrypted secrets. Keep them private.</p><button className="secondary-button" onClick={exportVault}>Download JSON backup</button></article><article className="settings-card warning-card"><p className="kicker">LOCK YOUR VAULT</p><h2>End this session</h2><p className="muted-copy">Locking clears your passphrase and decrypted entries from the page.</p><button className="danger-button" onClick={() => {setPassphrase("");setItems([]);setUnlocked(false);}}>Lock vault</button></article></section> : <>
        <section className="link-tools"><div><p className="kicker">BROWSE &amp; SAVE</p><h2>Find a saved item</h2><p className="muted-copy">Search the entries in your encrypted vault.</p></div><button className="secondary-button" onClick={() => openNew("website")}>＋ Save a web link</button><div className="link-form"><input aria-label="Search vault" placeholder="Search your vault" value={query} onChange={event => setQuery(event.target.value)}/><button type="button" onClick={() => {setQuery("");setFavoriteOnly(false);setFilter("all");}}>Clear</button></div></section>
        <div className="main-grid"><section className="item-column"><div className="collection-heading"><div><p className="kicker">SAVED IN YOUR VAULT</p><p className="muted-copy">{items.length} saved {items.length === 1 ? "item" : "items"}</p></div><button className="inline-link" onClick={() => openNew("twofa")}>＋ Set up 2FA</button></div>{visibleItems.length ? <div className="item-list">{visibleItems.map(item => <article className="vault-item" key={item.id}><div className={`item-icon ${item.type}`}>{categories.find(category => category.id === item.type)?.icon || "🔑"}</div><div className="item-main"><div className="item-title-row"><h2>{item.title}</h2><span className="type-tag">{item.type === "twofa" ? "2FA" : item.type}</span></div><p className="item-subtitle">{item.url || item.username || item.email || item.network || item.phone || "Private entry"}</p>{item.hint && <p className="item-hint">Hint: {item.hint}</p>}{revealed.includes(item.id) && <div className="item-details">{item.username && <p>Username: {item.username}</p>}{item.password && <p>Password: <code>{item.password}</code></p>}{item.url && <p>Website: <a href={item.url} target="_blank" rel="noreferrer">{item.url}</a></p>}{item.email && <p>Email: {item.email}</p>}{item.phone && <p>Phone: {item.phone}</p>}{item.network && <p>Network: {item.network}</p>}{item.secret && <p>Authenticator secret: <code>{item.secret}</code></p>}{item.notes && <p className="notes">{item.notes}</p>}</div>}<div className="item-actions"><button onClick={() => setRevealed(old => old.includes(item.id) ? old.filter(id => id !== item.id) : [...old,item.id])}>{revealed.includes(item.id) ? "Hide details" : "Show details"}</button><button onClick={() => void save(items.map(row => row.id === item.id ? {...row,favorite:!row.favorite} : row))}>{item.favorite ? "★ Favorite" : "☆ Favorite"}</button>{item.password && <button onClick={() => navigator.clipboard.writeText(item.password || "").then(() => setMessage("Copied to clipboard")).catch(() => setError("Clipboard unavailable."))}>Copy password</button>}<button onClick={() => editItem(item)}>Edit</button><button className="delete-action" onClick={() => {if (confirm(`Delete “${item.title}”?`)) void save(items.filter(row => row.id !== item.id));}}>Delete</button></div></div></article>)}</div> : <div className="empty-state"><span>🔐</span><h2>{items.length ? "No matching items" : "Your vault is ready for its first item"}</h2><p>{items.length ? "Try a different search or category." : "Add a password, contact, Wi-Fi network, or authenticator entry."}</p><button className="primary-button" onClick={() => openNew()}>Add your first item</button></div>}</section>
        <aside className="right-rail"><section className="rail-card pip-card"><div className="rail-head"><div><p className="kicker">VAULT BUDDY</p><h2>Pip is here to help</h2></div><span className="muted-copy">tap me!</span></div><button className="pip-stage" onClick={() => {setPipMood("♥");setTipIndex(index => index+1);setTimeout(() => setPipMood("☺"),1300);}} aria-label="Make Pip jump"><span className="pip">{pipMood}</span></button><p className="pip-tip">{["Tip: use a different long password for every account.","Tip: check a site's domain before entering a password.","Tip: keep your vault passphrase somewhere safe."][tipIndex%3]}</p></section><section className="rail-card"><h2>Quick add</h2><div className="quick-add">{categories.map(category => <button key={category.id} onClick={() => openNew(category.id)}>{category.icon} {category.title}</button>)}</div></section><section className="rail-card"><p className="kicker">SECURITY CHECKUP</p><h2>How safe is your vault?</h2><p className="muted-copy">This review runs locally while your vault is unlocked.</p><button className="dark-button full-button" onClick={() => {const passwords=items.map(item=>item.password).filter((value):value is string=>Boolean(value));const weak=passwords.filter(value=>value.length<12).length;const reused=new Set(passwords).size<passwords.length;setMessage(passwords.length?`${weak} short password${weak===1?"":"s"}; ${reused?"some reused passwords found":"no reused passwords found"}.`:"No saved passwords to review yet.");}}>Run security check</button></section><p className="privacy-callout">🔒 Your vault is encrypted on this device before cloud sync.</p></aside></div>
      </>}
      <footer className="dashboard-footer"><span>H/Pass · H/P Incorporated</span><span>{busy ? "Saving encrypted vault…" : message || "Your vault stays yours."}</span></footer>
    </main>
    {modal && <div className="modal-backdrop" onMouseDown={event => {if (event.target === event.currentTarget) setModal(false);}}><section className="item-modal" role="dialog" aria-modal="true" aria-labelledby="entry-title"><header><div><p className="kicker">SAVE TO YOUR VAULT</p><h2 id="entry-title">{editId ? "Edit entry" : "Add an item"}</h2></div><button className="close-button" onClick={() => setModal(false)} aria-label="Close">×</button></header><form className="original-form" onSubmit={submitEntry}><label>Item type<select value={entry.type} onChange={event => setEntry({...emptyForm(event.target.value as Kind),title:entry.title})}>{categories.map(category => <option key={category.id} value={category.id}>{category.title}</option>)}</select></label><label>Name<input required value={entry.title} onChange={event => setEntry({...entry,title:event.target.value})} placeholder="e.g. Personal email"/></label>{(entry.type === "password" || entry.type === "website") && <><label>Username or email<input value={entry.username} onChange={event => setEntry({...entry,username:event.target.value})} placeholder="name@example.com"/></label>{entry.type === "password" && <label>Password<input type="password" value={entry.password} onChange={event => setEntry({...entry,password:event.target.value})} placeholder="Your password"/></label>}{entry.type === "website" && <label>Website address<input type="url" required value={entry.url} onChange={event => setEntry({...entry,url:event.target.value})} placeholder="https://example.com"/></label>}</>}{entry.type === "contact" && <><label>Email<input type="email" value={entry.email} onChange={event => setEntry({...entry,email:event.target.value})}/></label><label>Phone<input type="tel" value={entry.phone} onChange={event => setEntry({...entry,phone:event.target.value})}/></label></>}{entry.type === "wifi" && <><label>Network name<input value={entry.network} onChange={event => setEntry({...entry,network:event.target.value})}/></label><label>Wi-Fi password<input type="password" value={entry.password} onChange={event => setEntry({...entry,password:event.target.value})}/></label></>}{entry.type === "twofa" && <label>Authenticator secret<input value={entry.secret} onChange={event => setEntry({...entry,secret:event.target.value})} placeholder="Paste your existing secret"/><small>This saves a secret; it does not configure 2FA on another service.</small></label>}<label>Reminder<input value={entry.hint} onChange={event => setEntry({...entry,hint:event.target.value})} placeholder="Optional private hint"/></label><label>Notes<textarea rows={3} value={entry.notes} onChange={event => setEntry({...entry,notes:event.target.value})}/></label>{error && <p className="notice error-notice">{error}</p>}<button className="primary-button" disabled={busy}>{busy ? "Saving securely…" : "Save encrypted item →"}</button></form></section></div>}
  </div>;
}
