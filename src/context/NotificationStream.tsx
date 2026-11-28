'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { EventSourcePolyfill } from 'event-source-polyfill';
import { toast } from 'react-toastify';
import axios from 'apis';

export default function NotificationStream() {
  const queries = useQueryClient();

  useEffect(() => {
    let stream: EventSourcePolyfill | undefined;
    let token: string | null = null;
    let latest: string | undefined;
    function syncSession() {
      const current = localStorage.getItem('accessToken');
      if (current === token) return;
      stream?.close();
      token = current;
      latest = undefined;
      queries.removeQueries(['notifications']);
      if (!current) return;
      const source = new EventSourcePolyfill(axios.defaults.baseURL + '/notify/stream', {
        headers: { Authorization: current },
        withCredentials: true,
      });
      stream = source;
      source.addEventListener('inbox', event => {
        if (current !== localStorage.getItem('accessToken')) return;
        const id = (event as MessageEvent<string>).data;
        if (id === latest) return;
        if (latest !== undefined) toast('새 알림이 도착했어요.');
        latest = id;
        queries.invalidateQueries(['notifications']);
      });
    }
    syncSession();
    // Same-tab token refresh does not emit a browser storage event.
    const timer = window.setInterval(syncSession, 1000);
    window.addEventListener('storage', syncSession);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('storage', syncSession);
      stream?.close();
    };
  }, [queries]);

  return null;
}
