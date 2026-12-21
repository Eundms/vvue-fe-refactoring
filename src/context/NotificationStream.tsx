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
        window.dispatchEvent(new Event('vvue:mail'));
        window.dispatchEvent(new Event('vvue:taste'));
        queries.invalidateQueries(['notifications']);
      });
    }
    function openNotification(event: MessageEvent) {
      const worker = event.source as ServiceWorker | null;
      const {type, path} = event.data || {};
      if (worker?.scriptURL !== location.origin + '/push-notifications.js' || type !== 'vvue:open-notification'
          || !/^\/(notification|calendar\?date=\d{4}-\d{2}-\d{2}|(?:d-day|memory|myvvue\/letters|taste-note\/question)\/\d+)$/.test(path)) return;
      event.ports[0]?.postMessage(true);
      location.assign(path);
    }
    navigator.serviceWorker?.addEventListener('message', openNotification);
    syncSession();
    // Same-tab token refresh does not emit a browser storage event.
    const timer = window.setInterval(syncSession, 1000);
    window.addEventListener('storage', syncSession);
    return () => {
      navigator.serviceWorker?.removeEventListener('message', openNotification);
      window.clearInterval(timer);
      window.removeEventListener('storage', syncSession);
      stream?.close();
    };
  }, [queries]);

  return null;
}
