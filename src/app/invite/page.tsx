'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
import api from 'apis';
import { captureInvite, forgetInvite, pendingInvite } from 'utils/invite';

export default function Invitation() {
  const { status } = useSession();
  const router = useRouter();
  const [nickname, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    captureInvite();
    if (!pendingInvite()) { setError('초대 링크를 다시 열어 주세요.'); return; }
    if (status !== 'authenticated') return;
    let active = true;
    async function preview() {
      const stage = await api.get('/landing/stage');
      if (!active) return;
      if (!stage.data?.stage) { router.replace('/auth'); return; }
      if (stage.data.stage === 'logged') { router.replace('/user/profile'); return; }
      if (stage.data.stage !== 'authed') { setError('이미 상대방과 연결된 계정이에요.'); return; }
      const res = await api.post('/invites/preview', { token: pendingInvite() }, { validateStatus: () => true });
      if (!active) return;
      if (res.status === 200) setName(res.data.nickname);
      else setError(res.status === 409 ? '내가 보낸 초대예요.' : '사용할 수 없는 초대예요. 새 링크를 요청해 주세요.');
    }
    void preview();
    return () => { active = false; };
  }, [status, router]);
  async function accept() {
    setBusy(true);
    const res = await api.post('/invites/accept', { token: pendingInvite() });
    if (res.status === 204) { forgetInvite(); router.replace('/user/marry/info'); }
    else { setError('초대를 수락할 수 없어요. 연결 상태를 확인해 주세요.'); setBusy(false); }
  }
  return <main className="couple-home"><section><h1>{nickname ? nickname + '님의 초대' : 'VVUE 초대'}</h1>
    <p role="status">{error || (nickname ? '두 사람의 일정과 추억을 함께 기록할까요?' : '프로필을 작성한 뒤 초대를 수락할 수 있어요.')}</p>
    {error ? <button onClick={() => { forgetInvite(); router.replace('/auth'); }}>홈으로</button>
      : status === 'unauthenticated' ? <button onClick={() => signIn('keycloak', { callbackUrl: '/auth' })}>로그인 또는 회원가입</button>
      : nickname && <><button disabled={busy} onClick={accept}>초대 수락하기</button>
        <button className="secondary" onClick={() => { forgetInvite(); router.replace('/main'); }}>나중에</button></>}
  </section></main>;
}
