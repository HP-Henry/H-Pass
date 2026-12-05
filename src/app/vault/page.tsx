"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { decryptVault, encryptVault, type VaultItem } from "@/lib/vault-crypto";

type Kind = "password" | "website" | "contact" | "wifi" | "twofa";
type Item = VaultItem & { type: Kind; icon?: string; iconImage?: string; url?: string; hint?: string; email?: string; phone?: string; network?: string; accountName?: string; secret?: string; notes?: string; favorite?: boolean };
type Palette = { id: string; name: string; bg: string; surface: string; text: string; muted: string; line: string; primary: string; dark: string; accent: string };
const palettes: Palette[] = [
  { id: "navy", name: "Midnight blue", bg: "#eef3fb", surface: "#ffffff", text: "#14233b", muted: "#71809a", line: "#dbe4f1", primary: "#438bff", dark: "#101d35", accent: "#71b8ff" },
  { id: "original", name: "H/P Original", bg: "#bd2929", surface: "#df4141", text: "#ffec45", muted: "#ffe477", line: "#ec6767", primary: "#2878ed", dark: "#922121", accent: "#428cff" },
  { id: "forest", name: "Forest", bg: "#edf5ed", surface: "#ffffff", text: "#193b2c", muted: "#718779", line: "#d8e7db", primary: "#43875d", dark: "#183b2b", accent: "#9ad48e" },
  { id: "lavender", name: "Lavender", bg: "#f4f0fa", surface: "#ffffff", text: "#35244b", muted: "#87799a", line: "#e5dced", primary: "#8b62cb", dark: "#35244b", accent: "#c6a8fa" },
  { id: "ocean", name: "Ocean", bg: "#eaf5f8", surface: "#ffffff", text: "#123948", muted: "#6c8991", line: "#d2e7ec", primary: "#1689a5", dark: "#123948", accent: "#62ccdb" },
  { id: "sunset", name: "Sunset", bg: "#fff2e9", surface: "#ffffff", text: "#49261f", muted: "#96766d", line: "#f0ddd3", primary: "#e36b48", dark: "#49261f", accent: "#ffbd7d" },
  { id: "rose", name: "Rose", bg: "#fcf0f3", surface: "#ffffff", text: "#482733", muted: "#987986", line: "#f0dce3", primary: "#cc5f82", dark: "#482733", accent: "#f2a9bd" },
  { id: "slate", name: "Slate", bg: "#eef1f4", surface: "#ffffff", text: "#283544", muted: "#788493", line: "#dbe1e7", primary: "#526a83", dark: "#283544", accent: "#91b2d4" },
  { id: "amber", name: "Amber", bg: "#fbf5e8", surface: "#ffffff", text: "#453719", muted: "#94825d", line: "#eee4ca", primary: "#c08727", dark: "#453719", accent: "#f0c45c" },
  { id: "mint", name: "Mint", bg: "#eaf7f2", surface: "#ffffff", text: "#1e4038", muted: "#718e86", line: "#d6ebe3", primary: "#35a587", dark: "#1e4038", accent: "#82dfbd" },
  { id: "plum", name: "Plum", bg: "#f5eff7", surface: "#ffffff", text: "#3f2945", muted: "#897991", line: "#e6dce9", primary: "#9455a6", dark: "#3f2945", accent: "#d1a1de" },
  { id: "coral", name: "Coral", bg: "#fff1ed", surface: "#ffffff", text: "#492b27", muted: "#957a74", line: "#f1ded8", primary: "#e16f5a", dark: "#492b27", accent: "#ffad98" },
  { id: "ice", name: "Ice blue", bg: "#eff8fc", surface: "#ffffff", text: "#203c4d", muted: "#758c99", line: "#dcebf2", primary: "#4a9ec7", dark: "#203c4d", accent: "#8ad6f0" },
  { id: "citrus", name: "Citrus", bg: "#f5f7e8", surface: "#ffffff", text: "#37401c", muted: "#858b66", line: "#e5e9cf", primary: "#8b9e36", dark: "#37401c", accent: "#cee269" },
  { id: "sand", name: "Warm sand", bg: "#f7f1e8", surface: "#ffffff", text: "#44382b", muted: "#918476", line: "#e9dfd2", primary: "#a8794b", dark: "#44382b", accent: "#d6b184" },
  { id: "mono", name: "Monochrome", bg: "#f1f1f1", surface: "#ffffff", text: "#202020", muted: "#777777", line: "#dddddd", primary: "#444444", dark: "#202020", accent: "#999999" },
  { id: "dark", name: "Dark mode", bg: "#111827", surface: "#1d293b", text: "#f1f5fb", muted: "#a0adc0", line: "#344258", primary: "#438bff", dark: "#0b1220", accent: "#71b8ff" },
  { id: "deepsea", name: "Deep sea", bg: "#0d202b", surface: "#14303c", text: "#e7f4f3", muted: "#9ab8bc", line: "#28505a", primary: "#20a8a5", dark: "#091a23", accent: "#6ce2d3" },
  { id: "berry", name: "Berry night", bg: "#25152c", surface: "#35203d", text: "#fff0fa", muted: "#c2a5bd", line: "#533454", primary: "#d34f98", dark: "#190e20", accent: "#f28fc4" },
  { id: "espresso", name: "Espresso", bg: "#28201c", surface: "#392e28", text: "#fff3e9", muted: "#c0aa99", line: "#57473c", primary: "#d18b51", dark: "#1d1714", accent: "#f2bd7a" },
  { id: "aurora", name: "Aurora", bg: "#172236", surface: "#202f48", text: "#f1f4ff", muted: "#a6b4cf", line: "#34445e", primary: "#8b75f7", dark: "#111a2a", accent: "#55dacb" },
];
const kinds: { id: Kind; name: string; icon: string }[] = [{ id: "password", name: "Passwords", icon: "🔑" }, { id: "website", name: "Web links", icon: "🌐" }, { id: "contact", name: "Contacts", icon: "♧" }, { id: "wifi", name: "Wi-Fi", icon: "⌁" }, { id: "twofa", name: "Authenticators", icon: "◉" }];
const blankForm = (type: Kind): Record<string, string> => ({ type, title: "", username: "", password: "", url: "", hint: "", notes: "", email: "", phone: "", network: "", accountName: "", secret: "" });

export default function VaultPage() {
  const [remote, setRemote] = useState<{ salt: string; iv: string; ciphertext: string } | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [passphrase, setPassphrase] = useState("");
  const [unlockInput, setUnlockInput] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("H-Pass member");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"items" | "settings">("items");
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<Record<string, string>>(blankForm("password"));
  const [editId, setEditId] = useState<string | null>(null);
  const [visible, setVisible] = useState<string[]>([]);
  const [theme, setTheme] = useState("navy");
  const [contrast, setContrast] = useState("standard");
  const [textSize, setTextSize] = useState("standard");
  const [reduceMotion, setReduceMotion] = useState(false);
  const [pipMood, setPipMood] = useState("☺");
  const [checkup, setCheckup] = useState("");
  const [linkCheck, setLinkCheck] = useState("");

  useEffect(() => {
    fetch("/api/vault", { cache: "no-store" }).then(async response => {
      if (!response.ok) { if (response.status === 401) location.href = "/account?mode=login"; else setError("Could not load your encrypted vault."); return; }
      const data = await response.json(); setRemote(data);
    }).catch(() => setError("Could not connect to your vault."));
    fetch("/api/auth/me", { cache: "no-store" }).then(async response => { if (response.ok) { const data = await response.json(); setEmail(data.email || ""); setName(data.name || data.email?.split("@")[0] || "H-Pass member"); } }).catch(() => {});
    try {
      const prefs = JSON.parse(localStorage.getItem("hpass.ui.v1") || "{}");
      if (prefs.theme) setTheme(prefs.theme);
      if (prefs.contrast) setContrast(prefs.contrast);
      if (prefs.textSize) setTextSize(prefs.textSize);
      setReduceMotion(!!prefs.reduceMotion);
    } catch { /* use defaults */ }
  }, []);

  useEffect(() => {
    const palette = palettes.find(item => item.id === theme) || palettes[0];
    const root = document.documentElement;
    const colors = contrast === "high" ? { bg: "#fff", surface: "#fff", text: "#101010", muted: "#333", line: "#555", primary: "#003bb5", dark: "#000", accent: "#005bff" } : contrast === "dark" ? { bg: "#000", surface: "#111", text: "#fff", muted: "#eee", line: "#aaa", primary: "#6db6ff", dark: "#fff", accent: "#8edfff" } : palette;
    for (const [key, value] of Object.entries(colors)) root.style.setProperty(`--color-${key}`, value);
    root.classList.toggle("a11y-large-text", textSize === "large");
    root.classList.toggle("a11y-extra-large-text", textSize === "larger");
    root.classList.toggle("a11y-reduce-motion", reduceMotion);
    localStorage.setItem("hpass.ui.v1", JSON.stringify({ theme, contrast, textSize, reduceMotion }));
  }, [theme, contrast, textSize, reduceMotion]);

  async function unlock(event: FormEvent) {
    event.preventDefault(); if (!remote) return;
    setError("");
    try { const decrypted = await decryptVault(unlockInput, remote); setItems(decrypted as Item[]); setPassphrase(unlockInput); setUnlockInput(""); setUnlocked(true); }
    catch { setError("That passphrase did not unlock your vault."); }
  }
  async function persist(nextItems: Item[]) {
    if (!remote || !passphrase) return;
    setBusy(true); setError(""); setStatus("");
    try {
      const encrypted = await encryptVault(passphrase, remote.salt, nextItems);
      const response = await fetch("/api/vault", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(encrypted) });
      if (!response.ok) throw new Error("Save failed");
      setRemote(encrypted); setItems(nextItems); setStatus("Saved securely");
    } catch { setError("Could not save your encrypted vault. Your edits are still on this screen; try again."); }
    finally { setBusy(false); }
  }
  function openAdd(type: Kind = "password") { setEditId(null); setForm(blankForm(type)); setModal(true); }
  function openEdit(item: Item) {
    setEditId(item.id);
    const nextForm = blankForm(item.type);
    for (const key of Object.keys(nextForm)) {
      const value = item[key];
      if (typeof value === "string") nextForm[key] = value;
    }
    setForm(nextForm);
    setModal(true);
  }
  async function saveItem(event: FormEvent) {
    event.preventDefault();
    const type = form.type as Kind;
    if (!form.title.trim()) { setError("Add a name for this entry."); return; }
    if (type === "website") { try { const url = new URL(form.url); if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error(); } catch { setError("Enter a complete HTTP or HTTPS website address."); return; } }
    const saved: Item = { ...form, id: editId || crypto.randomUUID(), type, title: form.title.trim() } as Item;
    const next = editId ? items.map(item => item.id === editId ? saved : item) : [saved, ...items];
    setModal(false); await persist(next);
  }
  const shown = useMemo(() => items.filter(item => (filter === "all" || (filter === "favorites" ? item.favorite : item.type === filter)) && `${item.title} ${item.username || ""} ${item.hint || ""} ${item.notes || ""} ${item.url || ""}`.toLowerCase().includes(query.toLowerCase())), [items, filter, query]);
  function toggleFavorite(item: Item) { void persist(items.map(row => row.id === item.id ? { ...row, favorite: !row.favorite } : row)); }
  async function signout() { await fetch("/api/auth/logout", { method: "POST" }); location.href = "/account?mode=login"; }
  function runCheckup() {
    const passwords = items.filter(item => item.password).map(item => ({ title: item.title, password: item.password }));
    if (!passwords.length) { setCheckup("No passwords yet. Add entries to check for short or reused passwords."); return; }
    const weak = passwords.filter(row => row.password.length < 12).length;
    const unique = new Set(passwords.map(row => row.password)).size;
    setCheckup(`${weak ? `${weak} password${weak === 1 ? " is" : "s are"} shorter than 12 characters. ` : "No short passwords found. "}${unique < passwords.length ? "Some passwords are reused—choose a unique password for each account." : "No reused passwords found."} This check runs only in your unlocked browser.`);
  }
  function exportFile(kind: "json" | "csv") {
    const text = kind === "json" ? JSON.stringify({ format: "H-Pass encrypted-session export", version: 1, items }, null, 2) : ["type,title,url,username,password,notes", ...items.map(item => [item.type,item.title,item.url,item.username,item.password,item.notes].map(value => `"${String(value || "").replaceAll('"','""')}"`).join(","))].join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: kind === "json" ? "application/json" : "text/csv" })); a.download = `hpass-vault.${kind}`; a.click(); URL.revokeObjectURL(a.href);
  }
  async function importFile(file?: File) { if (!file) return; try { const parsed = JSON.parse(await file.text()); const rows = Array.isArray(parsed) ? parsed : parsed.items; if (!Array.isArray(rows)) throw new Error(); await persist([...items, ...rows.map((row: Item) => ({ ...row, id: crypto.randomUUID() }))]); } catch { setError("That file is not a valid H-Pass JSON export."); } }

  if (!unlocked) return <main className="unlock-screen"><section className="unlock-card"><Link className="original-brand" href="/"><span className="logo-tile">H</span> H/Pass</Link><p className="kicker">YOUR PERSONAL SPACE</p><h1>Welcome to your vault.</h1><p className="muted-copy">Your collection is encrypted before it reaches the cloud. Unlock it with your private vault passphrase.</p><div className="secure-note">🔒 <span><strong>Encrypted by you.</strong> Your vault passphrase never leaves this device.</span></div><form onSubmit={unlock} className="original-form"><label>Vault passphrase<input autoFocus type="password" autoComplete="current-password" required minLength={12} value={unlockInput} onChange={event => setUnlockInput(event.target.value)} placeholder="Your private vault passphrase" /></label>{error && <p className="notice error-notice">{error}</p>}<button className="primary-button" disabled={!remote}>{remote ? "Unlock my vault →" : "Connecting to secure vault…"}</button></form><p className="small-note">Forgot your passphrase? It cannot be reset; only you can decrypt your vault.</p><button className="text-button" onClick={signout}>Sign out</button></section></main>;

  return <div className="dashboard">
    <aside className="sidebar">
      <Link className="original-brand" href="/"><span className="logo-tile">H</span> H/Pass</Link>
      <div className="profile-chip"><span className="avatar">{name.slice(0,1).toUpperCase()}</span><div><strong>{name}</strong><small>{email}</small></div></div>
      <p className="side-heading">YOUR VAULT</p>
      <nav className="side-nav" aria-label="Vault navigation">
        <button className={view === "items" && filter === "all" ? "side-link selected" : "side-link"} onClick={() => {setView("items");setFilter("all");}}><span>▦</span>All items <small>{items.length}</small></button>
        {kinds.map(kind => <button key={kind.id} className={view === "items" && filter === kind.id ? "side-link selected" : "side-link"} onClick={() => {setView("items");setFilter(kind.id);}}><span>{kind.icon}</span>{kind.name}<small>{items.filter(item => item.type === kind.id).length}</small></button>)}
        <button className={view === "items" && filter === "favorites" ? "side-link selected" : "side-link"} onClick={() => {setView("items");setFilter("favorites");}}><span>★</span>Favorites</button>
        <button className={view === "settings" ? "side-link selected settings-link" : "side-link settings-link"} onClick={() => setView("settings")}><span>⚙</span>Settings &amp; account</button>
      </nav>
      <div className="sidebar-spacer" />
      <p className="encrypted-badge">🔐 <span><strong>End-to-end encrypted</strong><br/>Only encrypted vault data is synced.</span></p>
      <button className="side-link signout" onClick={signout}><span>↪</span>Sign out</button>
      <p className="company-mark">H/P Incorporated</p>
    </aside>
    <main className="workspace">
      <header className="workspace-header"><div><p className="kicker">YOUR PERSONAL SPACE</p><h1>{view === "settings" ? "Settings" : filter === "all" ? "All your items" : filter === "favorites" ? "Favorites" : kinds.find(item => item.id === filter)?.name}</h1></div><div className="header-actions"><span className="save-indicator">{busy ? "Saving…" : status || "● Vault unlocked"}</span><button className="primary-button add-button" onClick={() => openAdd()}>＋ Add new item</button></div></header>
      {error && <p className="notice error-notice global-notice">{error}<button onClick={() => setError("")}>×</button></p>}
      {view === "items" ? <>
        <section className="link-tools"><div><p className="kicker">BROWSE &amp; SAVE</p><h2>Link checker &amp; web viewer</h2><p className="muted-copy">Check a URL’s format, save it as a bookmark, and preview sites that permit embedding.</p></div><button className="secondary-button" onClick={() => openAdd("website")}>＋ Save a web link</button><form className="link-form" onSubmit={event => {event.preventDefault();try {const u=new URL(linkCheck);setLinkCheck(["http:","https:"].includes(u.protocol)&&!u.username&&!u.password?`Looks okay: ${u.href}`:"Use a valid HTTP or HTTPS URL without embedded credentials.");}catch{setLinkCheck("Enter a complete website URL, such as https://example.com");}}}><input aria-label="Website address to check" placeholder="https://example.com" value={linkCheck.startsWith("Looks okay:")||linkCheck.startsWith("Enter ")||linkCheck.startsWith("Use ")?"":linkCheck} onChange={event=>setLinkCheck(event.target.value)}/><button>Check link</button></form>{(linkCheck.startsWith("Looks okay:")||linkCheck.startsWith("Enter ")||linkCheck.startsWith("Use "))&&<p className="link-result">{linkCheck}</p>}</section>
        <div className="main-grid"><section className="item-column"><label className="search-box"><span>⌕</span><input aria-label="Search your vault" placeholder="Search your vault" value={query} onChange={event=>setQuery(event.target.value)}/><kbd>⌘ K</kbd></label><div className="collection-heading"><div><p className="kicker">SAVED IN YOUR VAULT</p><p className="muted-copy">Your private collection, organized.</p></div><button className="inline-link" onClick={()=>openAdd("twofa")}>＋ Set up 2FA</button></div>
          {shown.length === 0 ? <div className="empty-state"><span>🔐</span><h2>{items.length ? "No matching items" : "Your vault is ready for its first item"}</h2><p>{items.length ? "Try a different search or category." : "Add a password, contact, Wi-Fi network, or authenticator entry."}</p><button className="primary-button" onClick={()=>openAdd()}>Add your first item</button></div> : <div className="item-list">{shown.map(item=><article className="vault-item" key={item.id}><div className={`item-icon ${item.type}`}>{item.icon || kinds.find(kind=>kind.id===item.type)?.icon || "🔑"}</div><div className="item-main"><div className="item-title-row"><h2>{item.title}</h2><span className="type-tag">{item.type === "twofa" ? "2FA" : item.type === "website" ? "Web link" : item.type}</span></div><p className="item-subtitle">{item.type === "website" ? item.url : item.username || item.email || item.network || item.phone || item.accountName || "Private entry"}</p>{item.hint && <p className="item-hint">Hint: {item.hint}</p>}{visible.includes(item.id) && <div className="item-details">{item.url&&<p>Website: <a href={item.url} target="_blank" rel="noreferrer">{item.url}</a></p>}{item.username&&<p>Username: {item.username}</p>}{item.email&&<p>Email: {item.email}</p>}{item.phone&&<p>Phone: {item.phone}</p>}{item.network&&<p>Network: {item.network}</p>}{item.password&&<p>Password: <code>{item.password}</code></p>}{item.secret&&<p>Authenticator secret: <code>{item.secret}</code></p>}{item.notes&&<p className="notes">{item.notes}</p>}</div>}<div className="item-actions"><button onClick={()=>setVisible(old=>old.includes(item.id)?old.filter(id=>id!==item.id):[...old,item.id])}>{visible.includes(item.id)?"Hide details":"Show details"}</button><button onClick={()=>toggleFavorite(item)}>{item.favorite?"★ Favorited":"☆ Favorite"}</button>{item.password&&<button onClick={()=>navigator.clipboard.writeText(item.password).then(()=>setStatus("Copied to clipboard")).catch(()=>setError("Clipboard unavailable."))}>Copy password</button>}<button onClick={()=>openEdit(item)}>Edit</button><button className="delete-action" onClick={()=>{if(confirm(`Delete “${item.title}”?`)) void persist(items.filter(row=>row.id!==item.id));}}>Delete</button></div></div></article>)}</div>}
        </section><aside className="right-rail"><section className="rail-card pip-card"><div className="rail-head"><div><p className="kicker">VAULT BUDDY</p><h2>Pip is here to help</h2></div><span className="muted-copy">tap me!</span></div><button className="pip-stage" onClick={()=>{setPipMood("♥");setTimeout(()=>setPipMood("☺"),1500);}} aria-label="Make Pip jump"><span className="pip">{pipMood}</span></button><p className="pip-tip">{items.length ? "Tip: check a site's domain carefully before entering a password." : "Tip: use a different long password for every account."}</p></section><section className="rail-card"><h2>Quick add</h2><div className="quick-add">{kinds.map(kind=><button key={kind.id} onClick={()=>openAdd(kind.id)}>{kind.icon} {kind.name}</button>)}</div></section><section className="rail-card"><p className="kicker">SECURITY CHECKUP</p><h2>How safe is your vault?</h2><p className="muted-copy">Check for short or reused saved passwords. This runs only while your vault is unlocked.</p><button className="dark-button full-button" onClick={runCheckup}>Run security check</button>{checkup&&<p className="checkup-result">{checkup}</p>}</section><p className="privacy-callout">🔒 Your items are encrypted on your device before cloud sync.</p></aside></div>
      </> : <section className="settings-grid"><article className="settings-card"><p className="kicker">PERSONALIZE</p><h2>Appearance</h2><p className="muted-copy">Choose from 20 color schemes. Your selection stays in this browser.</p><label>Color scheme<select value={theme} onChange={event=>setTheme(event.target.value)}>{palettes.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><div className="swatches"><i/><i/><i/></div></article><article className="settings-card"><p className="kicker">ACCESSIBILITY</p><h2>Comfort &amp; feedback</h2><p className="muted-copy">Tune contrast, text size, and motion.</p><label>Contrast mode<select value={contrast} onChange={event=>setContrast(event.target.value)}><option value="standard">Standard</option><option value="high">High contrast</option><option value="dark">Dark high contrast</option></select></label><label>Text size<select value={textSize} onChange={event=>setTextSize(event.target.value)}><option value="standard">Standard</option><option value="large">Large</option><option value="larger">Extra large</option></select></label><label className="check-label"><input type="checkbox" checked={reduceMotion} onChange={event=>setReduceMotion(event.target.checked)}/> Reduce animations</label></article><article className="settings-card"><p className="kicker">YOUR ACCOUNT</p><h2>Account details</h2><p><span>Name</span><strong>{name}</strong></p><p><span>Email</span><strong>{email}</strong></p><p className="muted-copy">Email verification was completed during account creation.</p><button className="danger-button" onClick={async()=>{if(confirm("Sign out of H-Pass? Your encrypted vault remains in Neon.")) await signout();}}>Sign out</button></article><article className="settings-card"><p className="kicker">MOVE YOUR DATA</p><h2>Export &amp; import</h2><p className="muted-copy">Exports contain decrypted secrets. Keep them private and delete them when finished.</p><div className="settings-actions"><button className="secondary-button" onClick={()=>exportFile("json")}>Download JSON</button><button className="secondary-button" onClick={()=>exportFile("csv")}>Download CSV</button><label className="secondary-button upload-button">Import JSON<input type="file" accept=".json,application/json" onChange={event=>void importFile(event.target.files?.[0])}/></label></div></article><article className="settings-card warning-card"><p className="kicker">IMPORTANT</p><h2>Vault passphrase</h2><p className="muted-copy">Your vault passphrase is never stored or sent to the server. If you forget it, the encrypted vault cannot be recovered.</p><button className="danger-button" onClick={()=>{setPassphrase("");setItems([]);setUnlocked(false);}}>Lock vault now</button></article></section>}
      <footer className="dashboard-footer"><span>H/Pass · H/P Incorporated</span><span>{status || "Your vault stays yours."}</span></footer>
    </main>
    {modal && <div className="modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setModal(false);}}><section className="item-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header><div><p className="kicker">SAVE TO YOUR VAULT</p><h2 id="modal-title">{editId?"Edit entry":"Add an item"}</h2></div><button className="close-button" onClick={()=>setModal(false)} aria-label="Close">×</button></header><form onSubmit={saveItem} className="original-form"><label>Item type<select value={form.type} onChange={event=>setForm({...blankForm(event.target.value as Kind),title:form.title})}>{kinds.map(kind=><option value={kind.id} key={kind.id}>{kind.name}</option>)}</select></label><label>Name<input autoFocus required value={form.title} onChange={event=>setForm({...form,title:event.target.value})} placeholder="e.g. Personal email"/></label>{(form.type==="password"||form.type==="website")&&<><label>Username or email<input value={form.username} onChange={event=>setForm({...form,username:event.target.value})} placeholder="name@example.com"/></label>{form.type==="password"&&<label>Password<input type="password" value={form.password} onChange={event=>setForm({...form,password:event.target.value})} placeholder="Your password"/></label>}{form.type==="website"&&<label>Website address<input type="url" required value={form.url} onChange={event=>setForm({...form,url:event.target.value})} placeholder="https://example.com"/></label>}</>}{form.type==="contact"&&<><label>Email<input type="email" value={form.email} onChange={event=>setForm({...form,email:event.target.value})}/></label><label>Phone<input type="tel" value={form.phone} onChange={event=>setForm({...form,phone:event.target.value})}/></label></>}{form.type==="wifi"&&<><label>Network name<input value={form.network} onChange={event=>setForm({...form,network:event.target.value})}/></label><label>Wi-Fi password<input type="password" value={form.password} onChange={event=>setForm({...form,password:event.target.value})}/></label>}{form.type==="twofa"&&<><label>Account / email<input value={form.accountName} onChange={event=>setForm({...form,accountName:event.target.value})}/></label><label>Authenticator secret<input value={form.secret} onChange={event=>setForm({...form,secret:event.target.value})} placeholder="Paste your existing secret"/><small>Keep this secret private. This entry does not configure 2FA on another service.</small></label></>}<label>Reminder<input value={form.hint} onChange={event=>setForm({...form,hint:event.target.value})} placeholder="Optional private hint"/></label><label>Notes<textarea rows={3} value={form.notes} onChange={event=>setForm({...form,notes:event.target.value})}/></label>{error&&<p className="notice error-notice">{error}</p>}<button className="primary-button" disabled={busy}>{busy?"Saving securely…":"Save encrypted item →"}</button></form></section></div>}
  </div>;
}
