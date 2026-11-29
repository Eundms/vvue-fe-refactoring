'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { IoLinkOutline } from 'react-icons/io5';
import api from 'apis';
import couple from 'assets/defaultMainImg.png';

export default function InviteHome() {
  const [link, setLink] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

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
    <main className="flex min-h-full flex-col bg-white text-gray-900" style={{fontFamily: 'Pretendard, sans-serif'}}>
      <header className="border-b border-gray-200 py-4 text-center text-xl" style={{fontFamily: 'Jua, sans-serif'}}>
        부부 연결하기
      </header>
      <section className="flex flex-1 flex-col items-center justify-center px-6 py-6 text-center">
        <div className="relative h-36 w-40 overflow-hidden" aria-hidden="true">
          <Image src={couple} alt="" fill sizes="160px" className="object-cover object-[50%_67%]" />
        </div>
        <h1 className="mt-5 text-2xl" style={{fontFamily: 'Jua, sans-serif'}}>
          {link ? '초대 링크가 준비됐어요' : '우리 둘을 연결해요'}
        </h1>
        <p className="mt-2 text-sm leading-6 text-gray-700">
          {link ? '링크를 복사해서 상대방에게 보내 주세요.' : '상대방이 초대를 수락하면 둘만의 달력과 추억 지도가 열려요.'}
        </p>
      </section>
      <div className="w-full px-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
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
          className="w-full rounded-lg bg-navy-400 py-3 text-lg text-white hover:bg-navy-600 disabled:opacity-60"
          style={{fontFamily: 'Jua, sans-serif'}}>
          {link ? '초대 링크 복사' : '초대 링크 만들기'}
        </button>
        {link && <button type="button" disabled={busy} onClick={cancel}
          className="mt-1 w-full py-2 text-sm text-gray-600 underline underline-offset-4">초대 취소</button>}
      </div>
    </main>
  );
}
