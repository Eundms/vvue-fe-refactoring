const pending = 'vvue.pendingInvite';
export function captureInvite() {
  const token = window.location.hash.slice(1);
  if (token) {
    sessionStorage.setItem(pending, token);
    history.replaceState(null, '', location.pathname);
  }
}
export function pendingInvite() { return sessionStorage.getItem(pending); }
export function forgetInvite() { sessionStorage.removeItem(pending); }
