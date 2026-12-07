// Keep only the last listed letter ID, scoped to this account on this browser.
const key=(owner:number)=>'vvue:inbox-seen:'+owner;
const updated='vvue:inbox-visited';

export function lastSeenLetter(owner:number|undefined) {
  if(!owner) return 0;
  try {return Number(localStorage.getItem(key(owner))) || 0;} catch {return 0;}
}

export function markInboxSeen(owner:number,id:number) {
  if(id<=lastSeenLetter(owner)) return;
  try {localStorage.setItem(key(owner),String(id));} catch {return;}
  window.dispatchEvent(new Event(updated));
}

export function subscribeToInboxVisits(callback:()=>void) {
  window.addEventListener('storage',callback);
  window.addEventListener(updated,callback);
  return ()=>{
    window.removeEventListener('storage',callback);
    window.removeEventListener(updated,callback);
  };
}
