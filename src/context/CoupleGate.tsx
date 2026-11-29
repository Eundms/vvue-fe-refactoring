'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from 'apis';
import NotificationStream from 'context/NotificationStream';
import Link from 'next/link';
const PairContext = createContext(true);
export const usePaired = () => useContext(PairContext);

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
      if (stage === 'authed' && ['/user/marry/info', '/user/marry/home-settings'].includes(path)) destination = '/main';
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
  const paired = check.stage === 'coded' || check.stage === 'complete';
  if (!paired && check.stage === 'authed' && (path === '/calendar' || path === '/memory-map' || path.startsWith('/memory/') || path.startsWith('/d-day/'))) {
    const feature = path.includes('memory') ? '추억 지도' : '달력';
    return <main className="flex h-full flex-col items-center justify-center gap-5 bg-white px-6 text-center">
      <h1 className="text-2xl" style={{fontFamily:'Jua, sans-serif'}}>{feature}</h1>
      <p className="text-sm text-gray-700">상대방과 연결하면 사용할 수 있어요.</p>
      <Link className="rounded-lg bg-navy-400 px-6 py-3 text-white" href="/user/marry/code">상대방 초대하기</Link>
      <Link href="/main" className="text-navy-700">홈으로</Link></main>;
  }
  return <PairContext.Provider value={paired}>{(paired || check.stage === 'authed') && <NotificationStream />}{children}</PairContext.Provider>;
}
