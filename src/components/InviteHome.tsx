'use client';

import InviteLayout, { invitePrimaryButton, inviteSecondaryButton } from './InviteLayout';
import { useEffect, useState } from 'react';
import { IoLinkOutline } from 'react-icons/io5';
import api from 'apis';

export default function InviteHome() {
  const [link, setLink] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const key = () => 'vvue.sentInvite.' + localStorage.getItem('userId');
  useEffect(() => {
    const raw = sessionStorage.getItem(key());
    if (!raw) return;
    try {
      const item = JSON.parse(raw);
      if (item.until > Date.now()) setLink(item.link);
      else sessionStorage.removeItem(key());
    } catch { sessionStorage.removeItem(key()); }
  }, []);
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
      const issued = location.origin + '/invite#' + res.data.token;
      sessionStorage.setItem(key(), JSON.stringify({link: issued, until: Date.now() + 7 * 86400000}));
      setLink(issued);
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
      sessionStorage.removeItem(key());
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
