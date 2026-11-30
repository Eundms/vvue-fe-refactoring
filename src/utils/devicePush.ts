import api from 'apis';

export function supportsPush() {
  return window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export async function disableDevicePush() {
  if (!supportsPush()) return;
  const worker = await navigator.serviceWorker.getRegistration('/device-push/');
  const subscription = await worker?.pushManager.getSubscription();
  if (!subscription) return;
  try {
    const response = await api.delete('/notify/push', {data:{endpoint:subscription.endpoint}});
    if (response.status !== 204) throw Error('알림 연결을 해제하지 못했어요.');
  } finally {
    await subscription.unsubscribe();
  }
}

export async function enableDevicePush() {
  if (await Notification.requestPermission() !== 'granted') throw Error('브라우저 설정에서 알림을 허용해 주세요.');
  const key = await api.get('/notify/push/key');
  if (key.status !== 200 || !key.data?.publicKey) throw Error('푸시 알림을 준비 중이에요.');
  const worker = await navigator.serviceWorker.register('/push-notifications.js', {scope:'/device-push/'});
  if (!worker.active) {
    const installing = worker.installing || worker.waiting;
    if (!installing) throw Error('알림을 준비하지 못했어요. 다시 시도해 주세요.');
    await new Promise<void>((resolve, reject) => {
      function check() {
        if (installing!.state === 'activated') resolve();
        else if (installing!.state === 'redundant') reject(Error('알림 설정을 다시 시도해 주세요.'));
      }
      installing.addEventListener('statechange', check);
      check();
    });
  }
  const subscription = await worker.pushManager.getSubscription() || await worker.pushManager.subscribe({
    userVisibleOnly:true, applicationServerKey:key.data.publicKey
  });
  const result = await api.post('/notify/push', subscription.toJSON());
  if (result.status !== 204) {
    await subscription.unsubscribe();
    throw Error('알림을 등록하지 못했어요. 다시 시도해 주세요.');
  }
}
