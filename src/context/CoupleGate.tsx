'use client';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from 'apis';
import NotificationStream from 'context/NotificationStream';
import InviteHome from '@components/InviteHome';
import { pendingInvite } from 'utils/invite';

export default function CoupleGate({children}: {children: React.ReactNode}) {
  const path = usePathname();
  const router = useRouter();
  const { status } = useSession();
  const publicPage = ['/', '/auth', '/invite'].includes(path);
  const [check, setCheck] = useState({path: '', stage: ''});
  useEffect(() => {
    if (publicPage || status === 'loading') return;
    if (status === 'unauthenticated') { router.replace('/auth'); return; }
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function checkStage() {
      const res = await api.get('/landing/stage');
      if (!active) return;
      const stage = res.data?.stage;
      if (res.status === 401) { router.replace('/auth'); return; }
      if (!stage) { setCheck({path,stage:'error'}); return; }
      let destination = path;
      if (stage === 'logged') destination = '/user/profile';
      if (stage === 'authed') destination = pendingInvite() ? '/invite' : '/main';
      if (stage === 'coded' && path === '/user/marry/code') destination = '/main';
      if (stage === 'complete' && ['/user/marry/code','/user/marry/info'].includes(path)) destination = '/main';
      if (path !== destination) { router.replace(destination); return; }
      setCheck({path,stage});
      if (stage === 'authed' || (stage === 'coded' && path === '/user/marry/info')) timer = setTimeout(checkStage, 3000);
    }
    void checkStage();
    return () => { active = false; clearTimeout(timer); };
  }, [path, router, publicPage, status]);
  if (publicPage) return <>{children}</>;
  if (check.path !== path || status !== 'authenticated') return null;
  if (check.stage === 'error') return <button onClick={() => location.reload()}>연결을 확인하고 다시 시도하기</button>;
  if (check.stage === 'authed') return <InviteHome />;
  return <>{['coded','complete'].includes(check.stage) && <NotificationStream />}{children}</>;
}
