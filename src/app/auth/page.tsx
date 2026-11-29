'use client';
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
      else loadingActions[stage](router);
    });
    return () => { active = false; };
  }, [data, router]);
  return <main className="p-6">
    <h1>우리의 일정과 추억</h1>
    <button disabled={status === 'loading'} onClick={() => signIn('keycloak', { callbackUrl: '/auth' })}>
      VVUE 계정으로 로그인
    </button>
  </main>;
}
