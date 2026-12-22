'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { EventSourcePolyfill } from 'event-source-polyfill';
import { toast } from 'react-toastify';
import axios from 'apis';
import {getAllNotificationApi} from 'apis/notificationApi';

export default function NotificationStream() {
  const queries = useQueryClient();

  useEffect(() => {
    let stream: EventSourcePolyfill | undefined;
    let token: string | null = null;
    let latest: string | undefined;
    async function announce(id: string, source: EventSourcePolyfill) {
      // The stream carries only the latest inbox ID. Never show text from another session.
      const page = await getAllNotificationApi({size: 1}).catch(() => null);
      if (stream !== source || token !== localStorage.getItem('accessToken') || id !== latest) return;
      const item = page?.vvueNotificationResDtoList[0];
      if (item?.notificationType === 'TASTE' && String(item.id) === id) {
        // The home dialog and inbox already display the question.
        if (location.pathname !== '/main' && location.pathname !== '/notification') {
          toast(item.content.body);
        }
        return;
      }
      toast('새 알림이 도착했어요.');
    }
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
      source.addEventListener('bucket', () => {
        if (stream === source && current === localStorage.getItem('accessToken')) {
          void queries.invalidateQueries(['bucket']);
        }
      });
      source.addEventListener('inbox', event => {
        if (current !== localStorage.getItem('accessToken')) return;
        const id = (event as MessageEvent<string>).data;
        if (id === latest) return;
        if (latest !== undefined) void announce(id, source);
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
      stream = undefined;
    };
  }, [queries]);

  return null;
}
