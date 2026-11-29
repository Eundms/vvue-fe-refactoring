'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
import api from 'apis';
import InviteLayout, { invitePrimaryButton, inviteSecondaryButton } from '@components/InviteLayout';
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
    if (res.status === 204) { forgetInvite(); router.replace('/main'); }
    else { setError('초대를 수락할 수 없어요. 연결 상태를 확인해 주세요.'); setBusy(false); }
  }
  const guest = status === 'unauthenticated';
  const title = error ? '초대를 확인해 주세요' : nickname ? nickname + '님의 초대' : '초대장이 도착했어요';
  const description = error || (nickname
    ? '초대를 수락하고 둘만의 달력과 추억 지도를 열어 보세요.'
    : guest ? '로그인하고 프로필을 작성하면 이 초대로 돌아와요.' : '초대를 확인하고 있어요.');

  return (
    <InviteLayout title={title} description={description}>
      <button type="button" className={invitePrimaryButton} style={{fontFamily: 'Jua, sans-serif'}}
        disabled={busy || (!error && !guest && !nickname)}
        onClick={() => {
          if (error) { forgetInvite(); router.replace('/auth'); }
          else if (guest) void signIn('keycloak', { callbackUrl: '/auth' });
          else void accept();
        }}>
        {error ? '홈으로' : guest ? '로그인 또는 회원가입' : busy ? '연결 중…' : '초대 수락하기'}
      </button>
      {nickname && !error && <button type="button" disabled={busy} className={inviteSecondaryButton}
        onClick={() => { forgetInvite(); router.replace('/main'); }}>나중에</button>}
    </InviteLayout>
  );
}
