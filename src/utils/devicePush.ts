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
  const subscribe = () => worker.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key.data.publicKey,
  });
  const existing = await worker.pushManager.getSubscription();
  let subscription = existing || await subscribe();
  const register = (device: PushSubscription) => api.post('/notify/push', device.toJSON());
  let result = await register(subscription);
  if (result.status === 409 && existing) {
    await existing.unsubscribe();
    subscription = await subscribe();
    result = await register(subscription);
  }
  if (result.status === 204) return;
  await subscription.unsubscribe();
  if (result.status === 400) throw Error('이 브라우저의 푸시 연결을 등록할 수 없어요. Chrome이나 Safari에서 다시 열어 주세요.');
  if (result.status === 401) throw Error('로그인이 만료됐어요. 다시 로그인한 뒤 알림을 켜 주세요.');
  if (result.status === 409) throw Error('이 기기에 이전 계정의 알림 연결이 남아 있어요. 브라우저의 사이트 설정에서 알림 권한을 재설정해 주세요.');
  throw Error('알림 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
}
