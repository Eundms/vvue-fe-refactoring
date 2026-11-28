'use client';
import { useEffect } from 'react';
import { signIn, useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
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
    loadingActions[auth.stage](router);
  }, [data, router]);
  return <main className="p-6">
    <h1>우리의 일정과 추억</h1>
    <button disabled={status === 'loading'} onClick={() => signIn('keycloak', { callbackUrl: '/auth' })}>
      VVUE 계정으로 로그인
    </button>
  </main>;
}
