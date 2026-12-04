'use client';
import Image from 'next/image';
import Logo from 'assets/Logo.png';
import { useEffect } from 'react';
import { signIn, useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import api from 'apis';
import { pendingInvite } from 'utils/invite';
import { loadingActions, LoginStatusType } from 'utils/loginUtils';

export default function AuthPage() {
  const router = useRouter();
  const { data, status } = useSession();
  useEffect(() => {
    const auth = (data as { vvue?: { userId: number; stage: LoginStatusType; accessToken: string; refreshToken: string } } | null)?.vvue;
    if (!auth) return;
    localStorage.setItem('userId', String(auth.userId));
    localStorage.setItem('accessToken', auth.accessToken);
    localStorage.setItem('refreshToken', auth.refreshToken);
    let active = true;
    api.get('/landing/stage').then(res => {
      if (!active) return;
      const stage: LoginStatusType = res.data?.stage;
      if (!stage) return;
      if (stage === 'authed' && pendingInvite()) router.replace('/invite');
      else if (stage !== 'logged' && new URLSearchParams(location.search).get('returnTo') === 'settings') router.replace('/settings');
      else loadingActions[stage](router);
    });
    return () => { active = false; };
  }, [data, router]);
  return (
    <main className="flex h-full min-h-0 flex-col overflow-auto bg-navy-500 px-4">
      <div className="my-auto flex w-full flex-col items-center gap-[12dvh] py-8">
        <Image src={Logo} alt="VVUE" priority className="h-auto w-52 max-w-full" />
        <button
          type="button"
          className="w-full rounded-xl bg-white px-4 py-4 font-bold text-neutral-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:bg-gray-100"
          disabled={status === 'loading'}
          onClick={() => signIn('keycloak', { callbackUrl: '/auth' })}
        >
          VVUE 계정으로 로그인
        </button>
      </div>
    </main>
  );
}
