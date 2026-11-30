'use client';
import {useEffect, useState} from 'react';
import {disableDevicePush, enableDevicePush, supportsPush} from 'utils/devicePush';

export default function DevicePushToggle() {
  const [enabled, setEnabled] = useState(false);
  const [supported, setSupported] = useState(false);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState('');
  useEffect(() => {
    setSupported(supportsPush());
    if (!supportsPush()) { setBusy(false); return; }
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
  return <section className="mx-2 mt-2 rounded-lg bg-white px-4 py-3 text-sm">
    <div className="flex items-center justify-between gap-3">
      <span>이 기기에서 푸시 알림 받기</span>
      <button type="button" role="switch" aria-label="이 기기에서 푸시 알림 받기" aria-checked={enabled}
        disabled={busy || !supported} onClick={toggle}
        className="rounded-full bg-navy-50 px-4 py-2 font-semibold text-navy-800 disabled:opacity-50">
        {enabled ? '켜짐' : '꺼짐'}
      </button>
    </div>
    {!busy && !supported && <p className="mt-2 text-gray-600">HTTPS로 접속해 주세요. iPhone에서는 홈 화면에 추가한 VVUE에서 켤 수 있어요.</p>}
    {message && <p role="status" className="mt-2 text-gray-600">{message}</p>}
  </section>;
}
