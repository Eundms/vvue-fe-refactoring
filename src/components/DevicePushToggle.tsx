'use client';
import SettingSwitch from './settings/SettingSwitch';
import {useEffect, useState} from 'react';
import {disableDevicePush, enableDevicePush, supportsPush} from 'utils/devicePush';

export default function DevicePushToggle() {
  const [enabled, setEnabled] = useState(false);
  const [supported, setSupported] = useState(false);
  const [busy, setBusy] = useState(true);
  const [hideContent, setHideContent] = useState(false);
  const [privacyBusy, setPrivacyBusy] = useState(true);
  const privacyKey = '/device-push/hide-content';
  const [message, setMessage] = useState('');
  useEffect(() => {
    setSupported(supportsPush());
    if (!supportsPush()) { setBusy(false); return; }
    caches.open('vvue-device-settings').then(cache => cache.match(privacyKey))
      .then(value => { setHideContent(Boolean(value)); setPrivacyBusy(false); })
      .catch(() => setMessage('이 기기의 알림 표시 설정을 읽지 못했어요.'));
    navigator.serviceWorker.getRegistration('/device-push/').then(worker => worker?.pushManager.getSubscription())
      .then(subscription => setEnabled(!!subscription))
      .catch(() => setMessage('알림 설정을 확인하지 못했어요.')).finally(() => setBusy(false));
  }, []);
  async function toggle() {
    setBusy(true);
    setMessage('');
    try {
      if (enabled) await disableDevicePush();
      else await enableDevicePush();
      setEnabled(!enabled);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }
  async function togglePrivacy() {
    setPrivacyBusy(true);
    try {
      const cache = await caches.open('vvue-device-settings');
      if (hideContent) await cache.delete(privacyKey);
      else await cache.put(privacyKey, new Response('1'));
      setHideContent(!hideContent);
      setMessage('');
      if (!hideContent) {
        const registration = await navigator.serviceWorker.getRegistration('/device-push/');
        (await registration?.getNotifications())?.forEach(notification => notification.close());
      }
    } catch {
      setMessage('알림 표시 설정을 확인하고 다시 시도해 주세요.');
    } finally { setPrivacyBusy(false); }
  }
  return <section className="mt-2 rounded-lg bg-white px-4 py-3 text-sm">
    <SettingSwitch label="이 기기에서 푸시 알림 받기" checked={enabled} disabled={busy || !supported} onChange={toggle} />
    {supported && <SettingSwitch label="이 기기에서 알림 내용 숨기기" checked={hideContent} disabled={privacyBusy} onChange={togglePrivacy} />}
    {!busy && !supported && <p className="mt-2 text-gray-600">HTTPS로 접속해 주세요. iPhone에서는 홈 화면에 추가한 VVUE에서 켤 수 있어요.</p>}
    {message && <p role="status" className="mt-2 text-gray-600">{message}</p>}
  </section>;
}
