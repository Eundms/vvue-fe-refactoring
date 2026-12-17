'use client';
import { ActionButton } from '@components/atoms/button/ActionButton';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
import api from 'apis';
import InviteLayout from '@components/InviteLayout';
import { watchInvite } from 'utils/watchInvite';
import { captureInvite, forgetInvite, pendingInvite } from 'utils/invite';

function reference() {
  const savedId = new URLSearchParams(location.search).get('saved');
  return savedId ? {savedId} : {token: pendingInvite()};
}

export default function Invitation() {
  const { status } = useSession();
  const router = useRouter();
  const [nickname, setName] = useState('');
  const [error, setError] = useState('');
  const [watch, setWatch] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    captureInvite();
    if (!reference().savedId && !pendingInvite()) { setError('초대 링크를 다시 열어 주세요.'); return; }
    if (status !== 'authenticated') return;
    let active = true;
    async function preview() {
      const stage = await api.get('/landing/stage');
      if (!active) return;
      if (!stage.data?.stage) { router.replace('/auth'); return; }
      if (stage.data.stage === 'logged') { router.replace('/user/profile'); return; }
      if (stage.data.stage !== 'authed') { setError('이미 상대방과 연결된 계정이에요.'); return; }
      const res = await api.post('/invites/preview', reference(), { validateStatus: () => true });
      if (!active) return;
      if (res.status === 200) { setName(res.data.nickname); setWatch(res.data.watch); }
      else if (res.data?.state === 'cancelled') setError('보낸 사람이 초대를 취소했어요. 새 링크를 요청해 주세요.');
      else setError(res.status === 409 ? '내가 보낸 초대예요.' : '사용할 수 없는 초대예요. 새 링크를 요청해 주세요.');
    }
    void preview();
    return () => { active = false; };
  }, [status, router]);
  useEffect(() => {
    if (!watch) return;
    return watchInvite(watch, state => {
      setError(state === 'cancelled' ? nickname + '님이 초대를 취소했어요.' : '사용할 수 없는 초대예요.');
      setNotice('');
    });
  }, [watch, nickname]);

  async function respond(action: 'accept' | 'defer') {
    setBusy(true);
    try {
      const res = await api.post('/invites/' + action, reference());
      if (res.status === 204) { forgetInvite(); router.replace(action === 'accept' ? '/user/marry/info?setup=1' : '/main'); return; }
      if (res.status === 410) setError(res.data?.state === 'cancelled' ? nickname + '님이 초대를 취소했어요.' : '사용할 수 없는 초대예요.');
      else if (res.status === 409) setError('연결 상태가 변경되었어요. 홈에서 확인해 주세요.');
      else setNotice('저장하지 못했어요. 다시 시도해 주세요.');
    } finally { setBusy(false); }
  }
  const guest = status === 'unauthenticated';
  const title = error ? '초대를 확인해 주세요' : nickname ? nickname + '님의 초대' : '초대장이 도착했어요';
  const description = error || (nickname
    ? '초대를 수락하고 둘만의 달력과 추억 지도를 열어 보세요.'
    : guest ? '로그인하고 프로필을 작성하면 이 초대로 돌아와요.' : '초대를 확인하고 있어요.');

  return (
    <InviteLayout homeAction={<button className="absolute left-4 text-base text-navy-700" disabled={busy} onClick={() => {
      if (nickname && !error) void respond('defer');
      else { forgetInvite(); router.replace('/main'); }
    }}>홈으로</button>} title={title} description={description}>
      {guest && !error && <p className="mb-3 text-center text-sm text-gray-700">
        이메일 인증이나 비밀번호 재설정을 다른 브라우저에서 마쳤다면, 처음 받은 초대 링크를 다시 열어 주세요.
      </p>}
      {notice && <p role="status" className="mb-2 text-center text-sm">{notice}</p>}
      <ActionButton type="button" className="w-full"
        disabled={busy || (!error && !guest && !nickname)}
        onClick={() => {
          if (error) { forgetInvite(); router.replace('/main'); }
          else if (guest) void signIn('keycloak', { callbackUrl: '/auth' });
          else void respond('accept');
        }}>
        {error ? '홈으로' : guest ? '로그인 또는 회원가입' : busy ? '처리 중…' : '초대 수락하기'}
      </ActionButton>
      {nickname && !error && <ActionButton variant="quiet" type="button" disabled={busy} className="w-full"
        onClick={() => void respond('defer')}>나중에</ActionButton>}
    </InviteLayout>
  );
}
