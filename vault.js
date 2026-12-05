const ACCOUNTS_KEY = 'hpass.accounts.v1';
const DATA_KEY = 'hpass.vault.';
const activeId = sessionStorage.getItem('hpass.active');
let accounts = [];
try {
  accounts = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]');
  if (!Array.isArray(accounts)) accounts = [];
} catch {
  accounts = [];
}
let user = accounts.find(item => item.id === activeId);

if (!user) {
  document.body.innerHTML = `
    <main class="mx-auto flex min-h-screen max-w-5xl items-center justify-center px-5 py-12">
      <section class="grid w-full overflow-hidden rounded-[28px] border border-[var(--color-line)] bg-[var(--color-surface)] shadow-xl md:grid-cols-[.9fr_1.1fr]">
        <div class="bg-[var(--color-dark)] p-8 text-white sm:p-10">
          <a href="/" class="flex items-center gap-3"><img src="https://uploads.onecompiler.io/44vve7ux2/452ye6sg4/IMG_2197.jpeg" alt="H/Pass" class="h-11 w-11 rounded-xl object-cover"><span class="text-xl font-extrabold">H/Pass</span></a>
          <p class="mt-12 text-xs font-bold uppercase tracking-[.18em] text-blue-200">Your personal space</p>
          <h1 class="mt-3 font-[var(--font-heading)] text-3xl font-extrabold leading-tight">Welcome to your vault.</h1>
          <p class="mt-4 text-sm leading-6 text-white/70">Sign in to open your saved items, or create a local demo account to get started.</p>
          <p class="mt-10 rounded-2xl border border-white/15 bg-white/5 p-4 text-xs leading-5 text-white/70">This preview keeps account details and vault entries in this browser only. They are not encrypted or synced. Do not use real passwords or secrets.</p>
        </div>
        <div class="p-7 sm:p-10">
          <form id="vault-login-form" class="space-y-4">
            <h2 class="font-[var(--font-heading)] text-2xl font-extrabold">Log in</h2>
            <p class="text-sm text-[var(--color-muted)]">Use the account you created in this browser.</p>
            <label class="block text-sm font-semibold">Email address<input required name="email" type="email" autocomplete="email" class="form-field"></label>
            <label class="block text-sm font-semibold">Master password<input required name="password" type="password" autocomplete="current-password" class="form-field"></label>
            <button class="w-full rounded-full bg-[var(--color-primary)] px-5 py-3.5 text-sm font-bold text-[var(--color-primary-contrast)]">Open my vault</button>
            <p id="vault-login-notice" class="hidden rounded-xl p-3 text-sm"></p>
          </form>
          <div class="my-7 flex items-center gap-3 text-xs text-[var(--color-muted)]"><span class="h-px flex-1 bg-[var(--color-line)]"></span>NEW TO H/PASS?<span class="h-px flex-1 bg-[var(--color-line)]"></span></div>
          <form id="vault-signup-form" class="space-y-4">
            <label class="block text-sm font-semibold">Your name<input required name="name" autocomplete="name" class="form-field" placeholder="Alex Morgan"></label>
            <label class="block text-sm font-semibold">Email address<input required name="email" type="email" autocomplete="email" class="form-field" placeholder="you@example.com"></label>
            <label class="block text-sm font-semibold">Create a master password<input required minlength="8" name="password" type="password" autocomplete="new-password" class="form-field" placeholder="At least 8 characters"></label>
            <button class="w-full rounded-full bg-[var(--color-dark)] px-5 py-3.5 text-sm font-bold text-white">Create local account</button>
            <p id="vault-signup-notice" class="hidden rounded-xl p-3 text-sm"></p>
          </form>
        </div>
      </section>
    </main>`;

  const showAccessNotice = (id, message, isError = true) => {
    const notice = document.getElementById(id);
    notice.textContent = message;
    notice.className = `rounded-xl p-3 text-sm ${isError ? 'bg-rose-50 text-rose-700' : 'bg-blue-50 text-blue-800'}`;
  };
  document.getElementById('vault-login-form').addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email')).trim().toLowerCase();
    const account = accounts.find(item => item.email === email && item.password === String(data.get('password')));
    if (!account) return showAccessNotice('vault-login-notice', 'No matching account was found in this browser. Check your details or create a local account below.');
    sessionStorage.setItem('hpass.active', account.id);
    location.reload();
  });
  document.getElementById('vault-signup-form').addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email')).trim().toLowerCase();
    if (accounts.some(item => item.email === email)) return showAccessNotice('vault-signup-notice', 'An account with this email already exists in this browser. Log in above.');
    const account = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      name: String(data.get('name')).trim(),
      email,
      password: String(data.get('password')),
      createdAt: new Date().toISOString()
    };
    accounts.push(account);
    try {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
      sessionStorage.setItem('hpass.active', account.id);
      location.reload();
    } catch {
      showAccessNotice('vault-signup-notice', 'This browser could not save your account. Check that local storage is available and try again.');
    }
  });
}

if (user) {
let vault = JSON.parse(localStorage.getItem(DATA_KEY + user.id) || '{"items":[],"verified":false,"theme":"navy"}');
let currentFilter = 'all';
let pendingSecret = '';
let timer;
const ACCESS_KEY = `hpass.accessibility.${user.id}`;
let accessPrefs = { contrast: 'standard', textSize: 'standard', reduceMotion: false, sound: false };
try { accessPrefs = { ...accessPrefs, ...JSON.parse(localStorage.getItem(ACCESS_KEY) || '{}') }; } catch { /* Keep accessible defaults. */ }
const experienceKeys = ['bg', 'surface', 'text', 'muted', 'line', 'primary', 'accent', 'dark'];
const palettes = [{
    id: 'navy',
    name: 'Midnight blue (default)',
    bg: '#eef3fb',
    surface: '#ffffff',
    text: '#14233b',
    muted: '#71809a',
    line: '#dbe4f1',
    primary: '#438bff',
    contrast: '#ffffff',
    dark: '#101d35',
    accent: '#71b8ff'
  },
  {
    id: 'original',
    name: 'H/P Original',
    bg: '#bd2929',
    surface: '#df4141',
    text: '#ffec45',
    muted: '#ffe477',
    line: '#ec6767',
    primary: '#2878ed',
    contrast: '#ffffff',
    dark: '#922121',
    accent: '#428cff'
  },
  {
    id: 'forest',
    name: 'Forest',
    bg: '#edf5ed',
    surface: '#ffffff',
    text: '#193b2c',
    muted: '#718779',
    line: '#d8e7db',
    primary: '#43875d',
    contrast: '#ffffff',
    dark: '#183b2b',
    accent: '#9ad48e'
  },
  {
    id: 'lavender',
    name: 'Lavender',
    bg: '#f4f0fa',
    surface: '#ffffff',
    text: '#35244b',
    muted: '#87799a',
    line: '#e5dced',
    primary: '#8b62cb',
    contrast: '#ffffff',
    dark: '#35244b',
    accent: '#c6a8fa'
  },
  {
    id: 'ocean',
    name: 'Ocean',
    bg: '#eaf5f8',
    surface: '#ffffff',
    text: '#123948',
    muted: '#6c8991',
    line: '#d2e7ec',
    primary: '#1689a5',
    contrast: '#ffffff',
    dark: '#123948',
    accent: '#62ccdb'
  },
  {
    id: 'sunset',
    name: 'Sunset',
    bg: '#fff2e9',
    surface: '#ffffff',
    text: '#49261f',
    muted: '#96766d',
    line: '#f0ddd3',
    primary: '#e36b48',
    contrast: '#ffffff',
    dark: '#49261f',
    accent: '#ffbd7d'
  },
  {
    id: 'rose',
    name: 'Rose',
    bg: '#fcf0f3',
    surface: '#ffffff',
    text: '#482733',
    muted: '#987986',
    line: '#f0dce3',
    primary: '#cc5f82',
    contrast: '#ffffff',
    dark: '#482733',
    accent: '#f2a9bd'
  },
  {
    id: 'slate',
    name: 'Slate',
    bg: '#eef1f4',
    surface: '#ffffff',
    text: '#283544',
    muted: '#788493',
    line: '#dbe1e7',
    primary: '#526a83',
    contrast: '#ffffff',
    dark: '#283544',
    accent: '#91b2d4'
  },
  {
    id: 'amber',
    name: 'Amber',
    bg: '#fbf5e8',
    surface: '#ffffff',
    text: '#453719',
    muted: '#94825d',
    line: '#eee4ca',
    primary: '#c08727',
    contrast: '#ffffff',
    dark: '#453719',
    accent: '#f0c45c'
  },
  {
    id: 'mint',
    name: 'Mint',
    bg: '#eaf7f2',
    surface: '#ffffff',
    text: '#1e4038',
    muted: '#718e86',
    line: '#d6ebe3',
    primary: '#35a587',
    contrast: '#ffffff',
    dark: '#1e4038',
    accent: '#82dfbd'
  },
  {
    id: 'plum',
    name: 'Plum',
    bg: '#f5eff7',
    surface: '#ffffff',
    text: '#3f2945',
    muted: '#897991',
    line: '#e6dce9',
    primary: '#9455a6',
    contrast: '#ffffff',
    dark: '#3f2945',
    accent: '#d1a1de'
  },
  {
    id: 'coral',
    name: 'Coral',
    bg: '#fff1ed',
    surface: '#ffffff',
    text: '#492b27',
    muted: '#957a74',
    line: '#f1ded8',
    primary: '#e16f5a',
    contrast: '#ffffff',
    dark: '#492b27',
    accent: '#ffad98'
  },
  {
    id: 'ice',
    name: 'Ice blue',
    bg: '#eff8fc',
    surface: '#ffffff',
    text: '#203c4d',
    muted: '#758c99',
    line: '#dcebf2',
    primary: '#4a9ec7',
    contrast: '#ffffff',
    dark: '#203c4d',
    accent: '#8ad6f0'
  },
  {
    id: 'citrus',
    name: 'Citrus',
    bg: '#f5f7e8',
    surface: '#ffffff',
    text: '#37401c',
    muted: '#858b66',
    line: '#e5e9cf',
    primary: '#8b9e36',
    contrast: '#ffffff',
    dark: '#37401c',
    accent: '#cee269'
  },
  {
    id: 'sand',
    name: 'Warm sand',
    bg: '#f7f1e8',
    surface: '#ffffff',
    text: '#44382b',
    muted: '#918476',
    line: '#e9dfd2',
    primary: '#a8794b',
    contrast: '#ffffff',
    dark: '#44382b',
    accent: '#d6b184'
  },
  {
    id: 'mono',
    name: 'Monochrome',
    bg: '#f1f1f1',
    surface: '#ffffff',
    text: '#202020',
    muted: '#777777',
    line: '#dddddd',
    primary: '#444444',
    contrast: '#ffffff',
    dark: '#202020',
    accent: '#999999'
  },
  {
    id: 'dark',
    name: 'Dark mode',
    bg: '#111827',
    surface: '#1d293b',
    text: '#f1f5fb',
    muted: '#a0adc0',
    line: '#344258',
    primary: '#438bff',
    contrast: '#ffffff',
    dark: '#0b1220',
    accent: '#71b8ff'
  },
  {
    id: 'deepsea',
    name: 'Deep sea',
    bg: '#0d202b',
    surface: '#14303c',
    text: '#e7f4f3',
    muted: '#9ab8bc',
    line: '#28505a',
    primary: '#20a8a5',
    contrast: '#ffffff',
    dark: '#091a23',
    accent: '#6ce2d3'
  },
  {
    id: 'berry',
    name: 'Berry night',
    bg: '#25152c',
    surface: '#35203d',
    text: '#fff0fa',
    muted: '#c2a5bd',
    line: '#533454',
    primary: '#d34f98',
    contrast: '#ffffff',
    dark: '#190e20',
    accent: '#f28fc4'
  },
  {
    id: 'espresso',
    name: 'Espresso',
    bg: '#28201c',
    surface: '#392e28',
    text: '#fff3e9',
    muted: '#c0aa99',
    line: '#57473c',
    primary: '#d18b51',
    contrast: '#ffffff',
    dark: '#1d1714',
    accent: '#f2bd7a'
  },
  {
    id: 'aurora',
    name: 'Aurora',
    bg: '#172236',
    surface: '#202f48',
    text: '#f1f4ff',
    muted: '#a6b4cf',
    line: '#34445e',
    primary: '#8b75f7',
    contrast: '#ffffff',
    dark: '#111a2a',
    accent: '#55dacb'
  }
];
const $ = selector => document.querySelector(selector);
const esc = value => String(value || '').replace(/[&<>"']/g, char => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
} [char]));

function persist() {
  localStorage.setItem(DATA_KEY + user.id, JSON.stringify(vault));
}

function applyTheme(id) {
  const p = palettes.find(item => item.id === id) || palettes[0];
  for (const [key, value] of Object.entries({
      bg: p.bg,
      surface: p.surface,
      text: p.text,
      muted: p.muted,
      line: p.line,
      primary: p.primary,
      contrast: p.contrast,
      dark: p.dark,
      accent: p.accent
    })) document.documentElement.style.setProperty('--color-' + key, value);
  vault.theme = p.id;
  persist();
  applyAccessibility();
}

function saveAccessPrefs() {
  localStorage.setItem(ACCESS_KEY, JSON.stringify(accessPrefs));
}

function applyAccessibility() {
  const root = document.documentElement;
  root.classList.toggle('a11y-large-text', accessPrefs.textSize === 'large');
  root.classList.toggle('a11y-extra-large-text', accessPrefs.textSize === 'larger');
  root.classList.toggle('a11y-reduce-motion', !!accessPrefs.reduceMotion);
  const contrast = accessPrefs.contrast;
  const palette = palettes.find(item => item.id === (vault.theme || 'navy')) || palettes[0];
  const colors = contrast === 'high' ? { bg: '#ffffff', surface: '#ffffff', text: '#101010', muted: '#333333', line: '#555555', primary: '#003bb5', contrast: '#ffffff', dark: '#000000', accent: '#005bff' }
    : contrast === 'dark' ? { bg: '#000000', surface: '#111111', text: '#ffffff', muted: '#eeeeee', line: '#aaaaaa', primary: '#6db6ff', contrast: '#000000', dark: '#ffffff', accent: '#8edfff' }
    : { bg: palette.bg, surface: palette.surface, text: palette.text, muted: palette.muted, line: palette.line, primary: palette.primary, contrast: palette.contrast, dark: palette.dark, accent: palette.accent };
  Object.entries(colors).forEach(([key, value]) => root.style.setProperty(`--color-${key}`, value));
  $('#contrast-mode').value = contrast;
  $('#text-size').value = accessPrefs.textSize;
  $('#reduce-motion').checked = !!accessPrefs.reduceMotion;
  $('#sound-cues').checked = !!accessPrefs.sound;
}

function init() {
  $('#user-name').textContent = user.name;
  $('#user-email').textContent = user.email;
  $('#avatar').textContent = (user.name || 'U').slice(0, 1).toUpperCase();
  $('#settings-name').textContent = user.name || '—';
  $('#settings-email').textContent = user.email || '—';
  $('#settings-created').textContent = user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Date unavailable';
  $('#palette-select').innerHTML = palettes.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
  $('#palette-select').value = vault.theme || 'navy';
  applyTheme(vault.theme || 'navy');
  applySavedExperience();
  render();
}

function render() {
  const query = ($('#search-input').value || '').toLowerCase();
  let items = vault.items.filter(item => (currentFilter === 'all' || item.type === currentFilter) && `${item.title} ${item.username || ''} ${item.hint || ''} ${item.notes || ''}`.toLowerCase().includes(query));
  $('#item-count').textContent = `${vault.items.length} saved ${vault.items.length === 1 ? 'item' : 'items'}`;
  $('#empty-state').classList.toggle('hidden', items.length > 0);
  $('#item-list').innerHTML = items.map(item => {
    const icon = item.iconImage ? `<img src="${esc(item.iconImage)}" alt="" class="h-7 w-7 rounded-lg object-cover">` : esc(item.icon || (item.type === 'wifi' ? '⌁' : item.type === 'contact' ? '♧' : item.type === 'twofa' ? '◉' : item.type === 'website' ? '🌐' : '🔑'));
    const subtitle = item.type === 'website' ? item.url : item.username || item.email || item.network || item.phone || item.accountName || '';
    return `<article class="vault-item"><div class="item-icon ${esc(item.type)}">${icon}</div><div class="min-w-0 flex-1"><div class="flex flex-wrap items-center gap-2"><h3 class="truncate font-bold">${esc(item.title)}</h3><span class="type-tag">${item.type==='twofa'?'2FA':item.type==='website'?'Web link':esc(item.type)}</span></div><p class="mt-1 truncate text-sm text-[var(--color-muted)]">${esc(subtitle)}</p>${item.hint?`<p class="mt-1 text-xs text-[var(--color-muted)]">Hint: ${esc(item.hint)}</p>`:''}<div class="item-details hidden mt-3 rounded-xl bg-[var(--color-bg)] p-3 text-sm">${item.url?`<p><span class="text-[var(--color-muted)]">Address</span> <a class="ml-1 break-all underline" target="_blank" rel="noopener noreferrer" href="${esc(item.url)}">${esc(item.url)}</a></p>`:''}${item.password?`<p><span class="text-[var(--color-muted)]">Password</span> <code class="ml-2 break-all">${esc(item.password)}</code></p>`:''}${item.network?`<p><span class="text-[var(--color-muted)]">Network</span> ${esc(item.network)}</p>`:''}${item.phone?`<p><span class="text-[var(--color-muted)]">Phone</span> ${esc(item.phone)}</p>`:''}${item.email?`<p><span class="text-[var(--color-muted)]">Email</span> ${esc(item.email)}</p>`:''}${item.notes?`<p class="mt-2 whitespace-pre-wrap">${esc(item.notes)}</p>`:''}${item.secret?`<p class="mt-2"><span class="text-[var(--color-muted)]">Authenticator secret</span><br><code class="break-all">${esc(item.secret)}</code></p><p class="mt-2 font-bold" data-totp="${esc(item.secret)}">Code: —</p>`:''}</div><div class="mt-2 flex flex-wrap gap-2">${item.type==='website'?`<button type="button" class="viewer-btn rounded-full bg-[var(--color-bg)] px-3 py-1.5 text-xs font-bold" data-item-id="${esc(item.id)}">Open preview</button>`:''}</div></div><div class="flex shrink-0 items-center gap-1"><button class="icon-button reveal-btn" title="Show details" aria-label="Show details">◉</button>${item.password?`<button class="icon-button copy-btn" title="Copy password" aria-label="Copy password">▢</button>`:''}<button class="icon-button delete-btn text-rose-500" title="Delete item" aria-label="Delete item">×</button></div></article>`;
  }).join('');
  updatePipTip();
  $('#item-list').querySelectorAll('.reveal-btn').forEach(btn => btn.onclick = () => {
    const details = btn.closest('.vault-item').querySelector('.item-details');
    details.classList.toggle('hidden');
    btn.textContent = details.classList.contains('hidden') ? '◉' : '⌃';
  });
  $('#item-list').querySelectorAll('.copy-btn').forEach(btn => btn.onclick = async () => {
    const item = items[Array.from($('#item-list').querySelectorAll('.copy-btn')).indexOf(btn)];
    try {
      await navigator.clipboard.writeText(item.password);
      toast('Password copied.');
    } catch {
      toast('Copy is unavailable in this browser.');
    }
  });
  $('#item-list').querySelectorAll('.viewer-btn').forEach(btn => btn.onclick = () => {
    const item = vault.items.find(saved => saved.id === btn.dataset.itemId);
    if (item) showWebsite(item.url, item.title);
  });
  $('#item-list').querySelectorAll('.delete-btn').forEach(btn => btn.onclick = () => {
    const index = Array.from($('#item-list').children).indexOf(btn.closest('.vault-item'));
    const item = items[index];
    if (confirm(`Delete “${item.title}”?`)) {
      vault.items = vault.items.filter(saved => saved.id !== item.id);
      persist();
      render();
    }
  });
  updateMascot();
}

function runSecurityCheck() {
  const results = $('#security-results');
  const savedPasswords = vault.items.filter(item => item.password).map(item => ({
    title: item.title || 'Untitled item',
    password: String(item.password)
  }));
  const findings = [];
  const weakItems = savedPasswords.filter(item => item.password.length < 12);
  const seen = new Map();
  const reusedItems = new Set();

  savedPasswords.forEach(item => {
    if (seen.has(item.password)) {
      reusedItems.add(item.title);
      reusedItems.add(seen.get(item.password));
    } else {
      seen.set(item.password, item.title);
    }
  });

  if (!savedPasswords.length) {
    findings.push('No saved passwords to check yet. Add passwords to get a vault checkup.');
  } else {
    if (weakItems.length) findings.push(`${weakItems.length} password${weakItems.length === 1 ? '' : 's'} shorter than 12 characters. Consider replacing them with longer, unique passwords.`);
    if (reusedItems.size) findings.push(`${reusedItems.size} saved item${reusedItems.size === 1 ? ' uses' : 's use'} a password also found elsewhere. Use a different password for every account.`);
    if (!vault.items.some(item => item.type === 'twofa')) findings.push('No authenticator entries saved. Consider enabling two-factor authentication on important accounts.');
    if (!findings.length) findings.push('No short or repeated saved passwords found. Keep using unique passwords and enable 2FA where available.');
  }

  let score = 100;
  if (!savedPasswords.length) score = 0;
  else {
    score -= Math.min(weakItems.length * 15, 45);
    score -= Math.min(reusedItems.size * 20, 40);
    if (!vault.items.some(item => item.type === 'twofa')) score -= 10;
    score = Math.max(score, 0);
  }

  const status = !savedPasswords.length ? 'No passwords yet' : score >= 80 ? 'Looking good' : score >= 50 ? 'Needs attention' : 'Action recommended';
  results.innerHTML = `<div class="rounded-xl bg-[var(--color-bg)] p-3"><div class="flex items-center justify-between gap-2"><span class="text-sm font-bold">${status}</span><span class="rounded-full bg-[var(--color-surface)] px-2.5 py-1 text-xs font-bold">${score}/100</span></div><ul class="mt-2 space-y-2 text-xs leading-5 text-[var(--color-muted)]">${findings.map(finding => `<li class="flex gap-2"><span aria-hidden="true">${finding.startsWith('No short') ? '✓' : '•'}</span><span>${esc(finding)}</span></li>`).join('')}</ul><p class="mt-3 border-t border-[var(--color-line)] pt-2 text-[10px] leading-4 text-[var(--color-muted)]">This is a basic on-device review only. It does not test for breaches, malware, or account security.</p></div>`;
  results.classList.remove('hidden');
}

function playSoundCue() {
  if (!accessPrefs.sound) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const audio = new AudioContextClass();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = 660;
    gain.gain.setValueAtTime(0.045, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + 0.12);
    oscillator.onended = () => audio.close();
  } catch { /* Audio is an optional enhancement only. */ }
}

function toast(message) {
  const box = $('#toast');
  box.textContent = message;
  box.classList.remove('hidden');
  playSoundCue();
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => box.classList.add('hidden'), 2600);
}

function openModal(type) {
  const form = $('#item-form');
  form.reset();
  $('#item-type').value = type || 'password';
  $('#item-fields').innerHTML = fieldsFor(type || 'password');
  $('#item-modal-title').textContent = type === 'wifi' ? 'Add Wi-Fi network' : type === 'contact' ? 'Add contact' : type === 'twofa' ? 'Set up an authenticator' : type === 'website' ? 'Save a web link' : 'Add a password';
  $('#item-modal').classList.remove('hidden');
  $('#item-modal').classList.add('flex');
}

function fieldsFor(type) {
  const input = (name, label, placeholder = '', kind = 'text', required = false) => `<label class="block text-sm font-semibold">${label}<input ${required?'required':''} name="${name}" type="${kind}" placeholder="${placeholder}" class="form-field"></label>`;
  const notes = `<label class="block text-sm font-semibold">Notes<textarea name="notes" rows="3" placeholder="Optional details" class="form-field"></textarea></label>`;
  if (type === 'website') return `<p class="rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-900">Only save links you recognize. H/Pass checks URL structure locally, not reputation or malware. Preview uses a sandbox and some sites refuse to load.</p>` + input('title', 'Bookmark name', 'My favorite site', 'text', true) + input('url', 'Website address (HTTPS)', 'https://example.com', 'url', true) + input('icon', 'Bookmark symbol (emoji or short text)', '🌐') + `<label class="block text-sm font-semibold">Optional icon image (PNG, JPEG, WEBP, GIF; max 500 KB)<input name="iconFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif" class="form-field" aria-label="Choose a bookmark icon"></label>` + input('hint', 'Reminder', 'What you use this site for') + notes;
  if (type === 'wifi') return input('title', 'Network label', 'Home Wi-Fi', 'text', true) + input('network', 'Network name (SSID)', 'My Wi-Fi', 'text', true) + input('password', 'Wi-Fi password', 'Password', 'text') + input('hint', 'Password hint', 'A reminder only') + notes;
  if (type === 'contact') return input('title', 'Contact name', 'Alex Morgan', 'text', true) + input('email', 'Email', 'alex@example.com', 'email') + input('phone', 'Phone number', '+1 555 0100', 'tel') + input('hint', 'Reminder', 'How you know them') + notes;
  if (type === 'twofa') return `<p class="rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-900">Create a time-based authenticator entry. Add this secret to your service’s 2FA setup, then confirm the rotating code. This browser-only demo cannot enable 2FA on other websites.</p>` + input('title', 'Account name', 'Work email', 'text', true) + input('accountName', 'Account / email', 'you@example.com') + `<div class="flex gap-2"><button id="generate-secret" type="button" class="secondary-button">Generate secret</button><button id="make-code" type="button" class="secondary-button">Show code</button></div><div id="secret-result" class="hidden rounded-xl bg-[var(--color-bg)] p-3 text-sm"><p class="text-xs text-[var(--color-muted)]">Setup secret (keep private)</p><code id="secret-text" class="mt-1 block break-all font-bold"></code><p id="current-code" class="mt-3 text-xl font-extrabold tracking-[.2em]"></p><p id="code-timer" class="text-xs text-[var(--color-muted)]"></p></div><input type="hidden" name="secret">` + notes;
  return input('title', 'Account name', 'Email, bank, or website', 'text', true) + input('username', 'Username or email', 'you@example.com') + input('password', 'Password', 'Enter or generate a password') + `<div class="flex gap-2"><button id="generate-password" type="button" class="secondary-button">Generate strong password</button><button id="toggle-password" type="button" class="secondary-button">Show / hide</button></div>` + input('hint', 'Password hint', 'A reminder that only you understand') + notes;
}
$('#add-item-btn').onclick = () => openModal('password');
$('#item-list').addEventListener('click', event => {
  if (event.target.closest('.delete-btn')) return;
});
$('#item-form').addEventListener('submit', async event => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const data = Object.fromEntries(formData.entries());
  const type = data.type;
  delete data.type;
  const iconFile = formData.get('iconFile');
  delete data.iconFile;
  if (type === 'website') {
    const safeURL = parseSafeURL(data.url);
    if (!safeURL) return toast('Use a valid HTTP or HTTPS website URL without a username or password.');
    data.url = safeURL.href;
    if (iconFile && iconFile.size) {
      if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(iconFile.type) || iconFile.size > 500 * 1024) return toast('Choose a PNG, JPEG, WEBP, or GIF image under 500 KB.');
      data.iconImage = await readFileAsDataURL(iconFile);
    }
  }
  if (type === 'twofa' && !data.secret) return toast('Generate an authenticator secret first.');
  vault.items.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    type,
    ...data,
    createdAt: new Date().toISOString()
  });
  persist();
  $('#item-modal').classList.add('hidden');
  $('#item-modal').classList.remove('flex');
  render();
  toast('Saved to this browser.');
});
$('#item-fields').addEventListener('click', event => {
  if (event.target.id === 'generate-password') {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*_-';
    let value = '';
    const bytes = crypto.getRandomValues(new Uint8Array(20));
    bytes.forEach(byte => value += chars[byte % chars.length]);
    $('#item-form').elements.password.value = value;
  }
  if (event.target.id === 'toggle-password') {
    const field = $('#item-form').elements.password;
    field.type = field.type === 'password' ? 'text' : 'password';
  }
  if (event.target.id === 'generate-secret') {
    pendingSecret = randomBase32(20);
    $('#item-form').elements.secret.value = pendingSecret;
    $('#secret-text').textContent = pendingSecret;
    $('#secret-result').classList.remove('hidden');
    updateTotp(pendingSecret, '#current-code', '#code-timer');
  }
  if (event.target.id === 'make-code') {
    const secret = $('#item-form').elements.secret.value;
    if (secret) {
      $('#secret-result').classList.remove('hidden');
      $('#secret-text').textContent = secret;
      updateTotp(secret, '#current-code', '#code-timer');
    }
  }
});
$('#modal-close').onclick = () => $('#item-modal').classList.add('hidden');
$('#search-input').addEventListener('input', render);
$('#run-security-check').addEventListener('click', runSecurityCheck);
$('#link-check-form').addEventListener('submit', event => {
  event.preventDefault();
  const result = $('#link-check-result');
  const parsed = parseSafeURL($('#link-check-input').value);
  result.classList.remove('hidden');
  if (!parsed) {
    result.innerHTML = '<strong class="text-rose-700">Invalid or risky URL format.</strong><br>Enter a complete HTTP or HTTPS address without embedded login credentials. Never open links you do not trust.';
    return;
  }
  result.innerHTML = `<strong class="text-emerald-700">URL format looks okay</strong><br><span class="break-all">${esc(parsed.href)}</span><br>This is only a local format check—not a reputation, malware, DNS, or availability scan. Confirm the domain is exactly the one you expect.`;
  $('#link-check-input').value = parsed.href;
});
$('#viewer-close').onclick = () => closeWebsiteViewer();
$('#experience-editor').value = JSON.stringify(currentExperience(), null, 2);
$('#apply-experience').onclick = applyExperienceEditor;
$('#reset-experience').onclick = () => {
  applyTheme(vault.theme || 'navy');
  localStorage.removeItem(DATA_KEY + user.id + '.experience');
  $('#experience-editor').value = JSON.stringify(currentExperience(), null, 2);
  setExperienceStatus('Reset to the selected color scheme.', false);
};
document.querySelectorAll('[data-filter]').forEach(btn => btn.addEventListener('click', () => {
  currentFilter = btn.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach(item => item.classList.toggle('active-filter', item === btn));
  $('#page-title').textContent = currentFilter === 'all' ? 'All your items' : currentFilter === 'twofa' ? 'Authenticators' : currentFilter[0].toUpperCase() + currentFilter.slice(1);
  render();
}));
document.querySelectorAll('[data-open]').forEach(btn => btn.addEventListener('click', () => openModal(btn.dataset.open)));
  $('#palette-select').addEventListener('change', event => applyTheme(event.target.value));
  $('#contrast-mode').addEventListener('change', event => { accessPrefs.contrast = event.target.value; saveAccessPrefs(); applyAccessibility(); toast('Contrast preference saved.'); });
  $('#text-size').addEventListener('change', event => { accessPrefs.textSize = event.target.value; saveAccessPrefs(); applyAccessibility(); toast('Text size preference saved.'); });
  $('#reduce-motion').addEventListener('change', event => { accessPrefs.reduceMotion = event.target.checked; saveAccessPrefs(); applyAccessibility(); toast('Motion preference saved.'); });
  $('#sound-cues').addEventListener('change', event => { accessPrefs.sound = event.target.checked; saveAccessPrefs(); if (accessPrefs.sound) playSoundCue(); toast('Sound cue preference saved.'); });
  $('#export-json').onclick = () => download(`hpass-vault-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify({
  format: 'H/Pass browser export',
  version: 1,
  exportedAt: new Date().toISOString(),
  items: vault.items
}, null, 2), 'application/json');
$('#export-csv').onclick = () => {
  const fields = ['type', 'title', 'url', 'icon', 'username', 'email', 'phone', 'network', 'password', 'hint', 'notes', 'accountName', 'secret'];
  const lines = [fields.join(','), ...vault.items.map(item => fields.map(key => '"' + String(item[key] || '').replace(/"/g, '""') + '"').join(','))];
  download(`hpass-vault-${new Date().toISOString().slice(0,10)}.csv`, lines.join('\n'), 'text/csv');
};

function parseSafeURL(value) {
  try {
    const parsed = new URL(String(value || '').trim());
    if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password || !parsed.hostname || parsed.hostname.includes(' ')) return null;
    return parsed;
  } catch {
    return null;
  }
}

function showWebsite(url, title = 'Website preview') {
  const parsed = parseSafeURL(url);
  if (!parsed) return toast('This bookmark has an invalid URL. Edit or remove it before opening.');
  $('#viewer-title').textContent = title;
  $('#viewer-address').textContent = parsed.href;
  $('#viewer-external').href = parsed.href;
  $('#viewer-frame').src = parsed.href;
  $('#web-viewer').classList.remove('hidden');
  $('#web-viewer').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeWebsiteViewer() {
  $('#viewer-frame').src = 'about:blank';
  $('#web-viewer').classList.add('hidden');
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function currentExperience() {
  return Object.fromEntries(experienceKeys.map(key => [key, getComputedStyle(document.documentElement).getPropertyValue(`--color-${key}`).trim()]));
}

function applySavedExperience() {
  try {
    const saved = JSON.parse(localStorage.getItem(DATA_KEY + user.id + '.experience') || '{}');
    for (const key of experienceKeys) if (typeof saved[key] === 'string' && /^#[0-9a-f]{6}$/i.test(saved[key])) document.documentElement.style.setProperty(`--color-${key}`, saved[key]);
    $('#experience-editor').value = JSON.stringify(currentExperience(), null, 2);
  } catch { /* Ignore malformed personalization and retain the selected palette. */ }
}

function setExperienceStatus(message, isError) {
  const status = $('#experience-status');
  status.textContent = message;
  status.className = `mt-3 text-xs font-semibold ${isError ? 'text-rose-700' : 'text-emerald-700'}`;
}

function applyExperienceEditor() {
  try {
    const config = JSON.parse($('#experience-editor').value);
    if (!config || Array.isArray(config) || typeof config !== 'object') throw Error();
    const keys = Object.keys(config);
    if (!keys.length || keys.some(key => !experienceKeys.includes(key)) || keys.some(key => typeof config[key] !== 'string' || !/^#[0-9a-f]{6}$/i.test(config[key]))) throw Error();
    for (const key of keys) document.documentElement.style.setProperty(`--color-${key}`, config[key]);
    localStorage.setItem(DATA_KEY + user.id + '.experience', JSON.stringify(config));
    $('#experience-editor').value = JSON.stringify(currentExperience(), null, 2);
    setExperienceStatus('Theme applied and saved in this browser. Only approved colors were changed.', false);
  } catch {
    setExperienceStatus('Could not apply. Use valid JSON with only approved keys and six-digit hex colors.', true);
  }
}

function updatePipTip() {
  const tip = $('#pip-tip');
  if (!tip) return;
  const tips = [
    'Tip: use a different long password for every account.',
    'Tip: a password hint should remind you without giving the secret away.',
    vault.items.some(item => item.type === 'website') ? 'Tip: check a bookmark’s domain carefully before entering a password.' : 'Tip: save trusted sites as bookmarks, then verify the domain before signing in.',
    vault.items.some(item => item.type === 'twofa') ? 'Tip: keep your authenticator setup secret private and store recovery codes safely.' : 'Tip: enable 2FA on important accounts and keep recovery codes somewhere safe.',
    'Tip: export files contain private data—store them securely and delete extra copies.'
  ];
  const index = Math.floor(Date.now() / 12000) % tips.length;
  tip.textContent = tips[index];
}

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], {
    type
  }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Export downloaded. Keep it somewhere safe.');
}
$('#import-file').addEventListener('change', async event => {
  try {
    const obj = JSON.parse(await event.target.files[0].text());
    const rows = Array.isArray(obj) ? obj : obj.items;
    if (!Array.isArray(rows)) throw Error();
    vault.items.push(...rows.map(row => ({
      ...row,
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())
    })));
    persist();
    render();
    toast('Import complete.');
  } catch {
    toast('That file does not look like a H/Pass JSON export.');
  }
  event.target.value = '';
});
  $('#settings-btn').onclick = () => {
  document.querySelectorAll('.view-panel').forEach(panel => panel.classList.add('hidden'));
  $('#settings-panel').classList.remove('hidden');
  $('#page-title').textContent = 'Settings';
};
$('#vault-nav').onclick = () => {
  document.querySelectorAll('.view-panel').forEach(panel => panel.classList.add('hidden'));
  $('#items-panel').classList.remove('hidden');
  $('#page-title').textContent = 'All your items';
  currentFilter = 'all';
  render();
};
$('#signout-btn').onclick = () => {
  sessionStorage.removeItem('hpass.active');
  location.href = '/';
};
$('#settings-verify').onclick = () => {
  $('#verify-panel').classList.remove('hidden');
  $('#verify-input').focus();
};
$('#delete-account-btn').onclick = () => {
  if (!confirm(`Delete the local H/Pass account for ${user.email}? This also permanently removes its saved vault data from this browser.`)) return;
  if (prompt('Type DELETE to confirm account removal:') !== 'DELETE') return toast('Account deletion cancelled.');
  const remainingAccounts = accounts.filter(account => account.id !== user.id);
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(remainingAccounts));
    localStorage.removeItem(DATA_KEY + user.id);
    localStorage.removeItem(DATA_KEY + user.id + '.experience');
    localStorage.removeItem(ACCESS_KEY);
    sessionStorage.removeItem('hpass.active');
    location.href = '/';
  } catch {
    toast('Could not remove local account data. Check browser storage permissions.');
  }
};
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    $('#search-input').focus();
  }
  if (event.key === 'Escape') {
    $('#item-modal').classList.add('hidden');
    $('#item-modal').classList.remove('flex');
    closeWebsiteViewer();
    $('#verify-panel').classList.add('hidden');
  }
});
$('#mascot').addEventListener('click', () => {
  const el = $('#mascot');
  el.classList.remove('mascot-jump');
  void el.offsetWidth;
  el.classList.add('mascot-jump');
  el.dataset.mood = ['happy', 'love', 'happy'][Math.floor(Math.random() * 3)];
  $('#mascot-face').textContent = el.dataset.mood === 'love' ? '♥' : '☺';
  setTimeout(() => $('#mascot-face').textContent = '☺', 1800);
});

function updateMascot() {
  const el = $('#mascot');
  if (el.dataset.mood === 'love') $('#mascot-face').textContent = '♥';
}

function randomBase32(length) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, b => chars[b % 32]).join('');
}
async function getTotp(secret) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const char of secret.toUpperCase().replace(/[^A-Z2-7]/g, '')) {
    bits += alphabet.indexOf(char).toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  const key = await crypto.subtle.importKey('raw', new Uint8Array(bytes), {
    name: 'HMAC',
    hash: 'SHA-1'
  }, false, ['sign']);
  const counter = Math.floor(Date.now() / 30000);
  const message = new ArrayBuffer(8);
  new DataView(message).setUint32(4, counter);
  const digest = new Uint8Array(await crypto.subtle.sign('HMAC', key, message));
  const offset = digest[digest.length - 1] & 15;
  const code = ((digest[offset] & 127) << 24) | ((digest[offset + 1] & 255) << 16) | ((digest[offset + 2] & 255) << 8) | (digest[offset + 3] & 255);
  return String(code % 1000000).padStart(6, '0');
}
async function updateTotp(secret, codeSelector, timerSelector) {
  try {
    $(codeSelector).textContent = await getTotp(secret);
    $(timerSelector).textContent = `Refreshes in ${30-Math.floor(Date.now()/1000)%30}s`;
  } catch {
    $(codeSelector).textContent = 'Requires a secure browser connection';
  }
}
setInterval(() => {
  document.querySelectorAll('[data-totp]').forEach(async el => {
    const secret = el.dataset.totp;
    el.textContent = 'Code: ' + await getTotp(secret);
  });
  const secret = $('#item-form').elements.secret?.value;
  if (secret && !$('#secret-result').classList.contains('hidden')) updateTotp(secret, '#current-code', '#code-timer');
}, 1000);
const gateBtn = $('#verify-corner');
gateBtn.onclick = () => $('#verify-panel').classList.toggle('hidden');
$('#verify-form').addEventListener('submit', event => {
  event.preventDefault();
  const code = $('#verify-input').value;
  if (code === '456') {
    vault.verified = true;
    persist();
    $('#verify-status').textContent = 'Verification skipped for this local preview.';
    $('#verify-status').classList.remove('hidden');
    $('#verify-input').value = '';
    return;
  }
  if (code.length < 4) {
    $('#verify-status').textContent = 'Enter your verification code, or use 456 to skip in this preview.';
    $('#verify-status').classList.remove('hidden');
    return;
  }
  vault.verified = true;
  persist();
  $('#verify-status').textContent = 'Code saved for this preview. Email delivery is not connected.';
  $('#verify-status').classList.remove('hidden');
});
$('#download-backup').onclick = () => $('#export-json').click();
init();
}
