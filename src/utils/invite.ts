const pending = 'vvue.pendingInvite';
const expiry = 'vvue.pendingInviteUntil';
const week = 7 * 24 * 60 * 60 * 1000;

export function captureInvite() {
  const token = window.location.hash.slice(1);
  if (token) {
    sessionStorage.setItem(pending, token);
    localStorage.setItem(pending, token);
    localStorage.setItem(expiry, String(Date.now() + week));
    history.replaceState(null, '', location.pathname);
  }
}

export function pendingInvite() {
  const shared = localStorage.getItem(pending);
  if (shared && Number(localStorage.getItem(expiry)) > Date.now()) {
    return sessionStorage.getItem(pending) || shared;
  }
  if (shared) forgetInvite();
  return sessionStorage.getItem(pending);
}

export function forgetInvite() {
  const current = sessionStorage.getItem(pending);
  sessionStorage.removeItem(pending);
  if (!current || localStorage.getItem(pending) === current) {
    localStorage.removeItem(pending);
    localStorage.removeItem(expiry);
  }
}
