const pending = 'vvue.pendingInvite';
const expiry = 'vvue.pendingInviteUntil';
const week = 7 * 24 * 60 * 60 * 1000;

export function captureInvite() {
  const token = window.location.hash.slice(1);
  if (token) {
    const until = String(Date.now() + week);
    for (const storage of [sessionStorage, localStorage]) {
      storage.setItem(pending, token);
      storage.setItem(expiry, until);
    }
    history.replaceState(null, '', location.pathname);
  }
}

export function pendingInvite() {
  const shared = localStorage.getItem(pending);
  const sharedUntil = Number(localStorage.getItem(expiry));
  const current = sessionStorage.getItem(pending);
  const storedUntil = sessionStorage.getItem(expiry);
  // Earlier versions stored the deadline only alongside the matching shared token.
  const currentUntil = storedUntil === null && current === shared ? sharedUntil : Number(storedUntil);
  const now = Date.now();
  const sharedValid = !!shared && Number.isFinite(sharedUntil) && sharedUntil > now;
  if (!sharedValid) {
    localStorage.removeItem(pending);
    localStorage.removeItem(expiry);
  }
  if (current && Number.isFinite(currentUntil) && currentUntil > now) {
    if (storedUntil === null) sessionStorage.setItem(expiry, String(currentUntil));
    return current;
  }
  sessionStorage.removeItem(pending);
  sessionStorage.removeItem(expiry);
  return sharedValid ? shared : null;
}

export function forgetInvite() {
  const current = sessionStorage.getItem(pending);
  sessionStorage.removeItem(pending);
  sessionStorage.removeItem(expiry);
  if (!current || localStorage.getItem(pending) === current) {
    localStorage.removeItem(pending);
    localStorage.removeItem(expiry);
  }
}
