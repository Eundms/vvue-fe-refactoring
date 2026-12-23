'use client';
import { ActionButton, ActionLink } from '@components/atoms/button/ActionButton';
import { createContext, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from 'apis';
import Image from 'next/image';
import logo from 'assets/LogoOnly.png';
import { IoRefreshOutline } from 'react-icons/io5';
import NotificationStream from 'context/NotificationStream';
import { menus } from 'constants/nav';
const PairContext = createContext(true);
export const usePaired = () => useContext(PairContext);

export default function CoupleGate({children}: {children: React.ReactNode}) {
  const path = usePathname();
  const router = useRouter();
  const { status } = useSession();
  const publicPage = ['/', '/auth', '/invite'].includes(path);
  const [attempt,setAttempt] = useState(0);
  const [check, setCheck] = useState({path: '', stage: '', sessionToken: ''});
  useEffect(() => {
    if (publicPage || status === 'loading') return;
    if (status === 'unauthenticated') { router.replace('/auth'); return; }
    const sessionToken = localStorage.getItem('accessToken') ?? '';
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function checkStage() {
      const res = await api.get('/landing/stage').catch(() => null);
      if (!active) return;
      const stage = res?.data?.stage;
      if (res?.status === 401) { router.replace('/auth'); return; }
      if (!stage) { setCheck({path,stage:'error',sessionToken}); return; }
      let destination = path;
      if (stage === 'logged') destination = '/user/profile';
      if (stage === 'authed' && path === '/user/marry/info') destination = '/main';
      if (stage === 'coded' && path === '/user/marry/code') destination = '/main';
      if (stage === 'complete' && path === '/user/marry/code') destination = '/main';
      if (path !== destination) { router.replace(destination); return; }
      setCheck(previous => previous.path === path && previous.stage === stage && previous.sessionToken === sessionToken
        ? previous : {path, stage, sessionToken});
      if (stage === 'authed') timer = setTimeout(checkStage, 3000);
    }
    void checkStage();
    return () => { active = false; clearTimeout(timer); };
  }, [path, router, publicPage, status, attempt]);
  if (publicPage) return <>{children}</>;
  if (status !== 'authenticated') return null;
  const paired = check.stage === 'coded' || check.stage === 'complete';
  // Keep the shared shell mounted while revalidating a tab in the same session.
  const tabTransition = paired && menus.some(menu => menu.to === check.path)
    && menus.some(menu => menu.to === path) && check.sessionToken
    && check.sessionToken === localStorage.getItem('accessToken');
  if (check.path !== path && !tabTransition) return null;
  if (check.stage === 'error' || check.stage === 'retrying') {
    const retrying = check.stage === 'retrying';
    return <main className="flex h-full flex-1 flex-col items-center justify-center bg-white px-6 text-center">
      <div className="grid h-20 w-20 place-items-center rounded-3xl bg-[#E5F0FF]">
        <Image src={logo} alt="" width={52} height={52}/>
      </div>
      <h1 className="mt-5 text-gray-800 vvue-type-title">잠시 연결이 끊겼어요</h1>
      <p className="mt-2 text-sm leading-6 text-gray-600" role="status">{retrying ? '다시 연결하고 있어요.' : '인터넷 연결을 확인한 뒤 다시 시도해 주세요.'}</p>
      <ActionButton disabled={retrying} type="button" className="mt-6"
        onClick={()=>{setCheck({...check,stage:'retrying'});setAttempt(n=>n+1);}}>
        <IoRefreshOutline aria-hidden="true" size={17}/>다시 시도
      </ActionButton>
    </main>;
  }
  if (!paired && check.stage === 'authed' && (path === '/myvvue/bucket' || path.startsWith('/taste-note/') || path === '/calendar' || path === '/memory-map' || path.startsWith('/memory/') || path.startsWith('/d-day/'))) {
    const feature = path === '/myvvue/bucket' ? '우리의 버킷리스트' : path.startsWith('/taste-note/') ? '취향 노트' : path.includes('memory') ? '추억 지도' : '달력';
    return <main className="flex h-full flex-col items-center justify-center gap-5 bg-white px-6 text-center">
      <h1 className="vvue-type-title">{feature}</h1>
      <p className="text-sm text-gray-700">상대방과 연결하면 사용할 수 있어요.</p>
      <ActionLink href="/user/marry/code">상대방 초대하기</ActionLink>
      <ActionLink variant="quiet" href="/main">홈으로</ActionLink></main>;
  }
  return <PairContext.Provider value={paired}>{(paired || check.stage === 'authed') && <NotificationStream />}{children}</PairContext.Provider>;
}
