import { EventSourcePolyfill } from 'event-source-polyfill';

export function watchInvite(hash: string, closed: (state: string) => void) {
  const stream = new EventSourcePolyfill('/back/api/invites/watch/' + hash, {
    headers: {Authorization: localStorage.getItem('accessToken') || ''},
  });
  stream.addEventListener('invite', event => {
    const state = (event as MessageEvent<string>).data;
    if (state === 'active') return;
    stream.close();
    closed(state);
  });
  return () => stream.close();
}
