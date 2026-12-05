const STORAGE_KEY = 'hpass.accounts.v1';

function readAccounts() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveAccounts(accounts) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
}

function showNotice(message, type = 'success') {
  const box = document.getElementById('auth-notice');
  if (!box) return;
  box.textContent = message;
  box.className = `mt-4 rounded-xl p-3 text-sm ${type === 'error' ? 'bg-rose-50 text-rose-700' : 'bg-blue-50 text-blue-800'}`;
}
const signupForm = document.getElementById('signup-form');
if (signupForm) signupForm.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(signupForm);
  const email = String(data.get('email')).trim().toLowerCase();
  const accounts = readAccounts();
  if (accounts.some(account => account.email === email)) return showNotice('An account with this email already exists in this browser. Log in instead.', 'error');
  const account = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    name: String(data.get('name')).trim(),
    email,
    password: String(data.get('password')),
    createdAt: new Date().toISOString()
  };
  accounts.push(account);
  saveAccounts(accounts);
  sessionStorage.setItem('hpass.active', account.id);
  location.href = '/vault';
});
const loginForm = document.getElementById('login-form');
if (loginForm) loginForm.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(loginForm);
  const email = String(data.get('email')).trim().toLowerCase();
  const account = readAccounts().find(item => item.email === email && item.password === String(data.get('password')));
  if (!account) return showNotice('We couldn’t find a matching local account. Check your details or create an account.', 'error');
  sessionStorage.setItem('hpass.active', account.id);
  location.href = '/vault';
});
