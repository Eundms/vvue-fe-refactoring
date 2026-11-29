'use client';

import InviteLayout, { invitePrimaryButton, inviteSecondaryButton } from './InviteLayout';
import { useEffect, useState } from 'react';
import { IoLinkOutline } from 'react-icons/io5';
import api from 'apis';
import Link from 'next/link';
import { watchInvite } from 'utils/watchInvite';

type Saved = { id: string; nickname: string; watch: string };

export default function InviteHome() {
  const [link, setLink] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const [saved, setSaved] = useState<Saved[]>([]);
  useEffect(() => {
    let live = true;
    async function load() {
      const res = await api.get<Saved[]>('/invites/saved');
      if (live && res.status === 200) setSaved(res.data);
    }
    void load();
    window.addEventListener('focus', load);
    return () => { live = false; window.removeEventListener('focus', load); };
  }, []);
  useEffect(() => {
    const stop = saved.map(item => watchInvite(item.watch, () => {
      setSaved(previous => previous.filter(row => row.id !== item.id));
    }));
    return () => stop.forEach(close => close());
  }, [saved]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function issue() {
    setNotice('');
    setBusy(true);
    try {
      const res = await api.post('/invites');
      if (!res.data?.token) throw new Error();
      setLink(location.origin + '/invite#' + res.data.token);
    } catch {
      setNotice('초대를 만들지 못했어요. 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    try {
      const res = await api.delete('/invites');
      if (res.status !== 200) throw new Error();
      setLink('');
      setNotice('초대를 취소했어요.');
    } catch {
      setNotice('취소하지 못했어요. 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setNotice('초대 링크를 복사했어요.');
    } catch {
      document.querySelector<HTMLInputElement>('#invite-link')?.select();
      setNotice('선택된 링크를 복사해 주세요.');
    }
  }

  return (
    <InviteLayout title={link ? '초대 링크가 준비됐어요' : '우리 둘을 연결해요'}
      description={link ? '링크를 복사해서 상대방에게 보내 주세요.' : '상대방이 초대를 수락하면 둘만의 달력과 추억 지도가 열려요.'}>
        {saved.map(item => <div key={item.id} className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-navy-50 p-4">
          <span className="break-all text-sm font-semibold">{item.nickname}님의 초대가 있어요</span>
          <Link className="shrink-0 font-semibold text-navy-700" href={'/invite?saved=' + item.id}>초대 보기</Link>
        </div>)}
        <div role="status" className="mb-2 min-h-[24px] text-center text-sm text-gray-700">{notice}</div>
        {link && <div className="mb-4">
          <label htmlFor="invite-link" className="mb-2 flex justify-between text-sm font-semibold">
            초대 링크 <span className="font-normal text-gray-600">7일간 유효</span>
          </label>
          <div className="flex items-center gap-2 rounded-lg bg-navy-50 px-3 text-navy-800">
            <IoLinkOutline size={19} aria-hidden="true" />
            <input id="invite-link" value={link} readOnly onFocus={e => e.target.select()}
              className="min-w-0 flex-1 truncate bg-navy-50 py-3 text-sm" />
          </div>
        </div>}
        <button type="button" disabled={busy} onClick={link ? copy : issue}
          className={invitePrimaryButton}
          style={{fontFamily: 'Jua, sans-serif'}}>
          {link ? '초대 링크 복사' : '초대 링크 만들기'}
        </button>
        {link && <button type="button" disabled={busy} onClick={cancel}
          className={inviteSecondaryButton}>초대 취소</button>}
    </InviteLayout>
  );
}
