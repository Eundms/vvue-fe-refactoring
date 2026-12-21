'use client';

import {useEffect, useRef, useState} from 'react';
import Image from 'next/image';
import {IoCloseOutline} from 'react-icons/io5';
import Heart from 'assets/HeartIcon.png';
import {ActionLink} from '@components/atoms/button/ActionButton';
import {useSession} from 'next-auth/react';
import {draftLabel, getCurrentRound, type TasteRound} from 'apis/tasteApi';
import {useMail, type Banner} from '../myvvue/letters/mail';

export default function TodayQuestion() {
  const {data: session} = useSession();
  const owner = (session as {vvue?: {userId: number}} | null)?.vvue?.userId;
  const {data: banners, error: mailError} = useMail<Banner[]>('/event-banners');
  const [round, setRound] = useState<TasteRound | null>(null);

  useEffect(() => {
    if (!owner) return;
    let version = 0;
    async function refresh() {
      const request = ++version;
      const latest = await getCurrentRound().catch(() => null);
      if (version === request) setRound(latest);
    }
    void refresh();
    window.addEventListener('pageshow', refresh);
    window.addEventListener('vvue:taste', refresh);
    return () => {
      ++version;
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('vvue:taste', refresh);
    };
  }, [owner]);

  if (!round || round.me.id !== owner || round.myAnswer || round.revealed) return null;
  if (!banners && !mailError) return null;
  if (banners?.some(b => b.receivedId && Date.parse(b.opensAt) <= Date.now())) return null;
  return <QuestionDialog key={round.id} round={round}/>;
}

function QuestionDialog({round}: {round: TasteRound}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const key = `vvue:taste:dismissed:${round.me.id}:${round.marriedId}`;
  const resume = draftLabel(round.me.id, round.id);
  const {question} = round;
  useEffect(() => {
    const element = dialog.current!;
    try {
      if (sessionStorage.getItem(key) === String(round.id)) return;
    } catch { /* Storage may be unavailable in private browsing. */ }
    element.showModal();
    element.querySelector('h2')?.focus({preventScroll: true});
    return () => element.close();
  }, [key, round.id]);

  function dismiss() {
    dialog.current?.close();
    try { sessionStorage.setItem(key, String(round.id)); } catch { /* Already closed. */ }
  }
  return <dialog ref={dialog} aria-labelledby="today-question" onCancel={e=>{e.preventDefault();dismiss();}}
    onClick={e=>{if(e.target===dialog.current)dismiss();}}
    className="fixed inset-x-0 bottom-[max(14px,env(safe-area-inset-bottom))] top-auto mx-auto mb-0 max-h-[90dvh] w-[calc(100%-28px)] max-w-[468px] rounded-[22px] bg-white p-0 text-center text-gray-900 shadow-lg backdrop:bg-[rgba(15,28,49,0.34)]">
    <div className="relative p-[18px] pt-6">
      <button type="button" aria-label="닫기" onClick={dismiss} className="absolute right-1.5 top-1.5 grid h-11 w-11 place-items-center rounded-full text-gray-700">
        <IoCloseOutline size={21} aria-hidden="true"/>
      </button>
      <div className="flex items-center justify-center gap-1.5 text-sm font-semibold text-navy-700">
        <Image src={Heart} alt="" width={21} height={21} unoptimized/>둘만의 질문
      </div>
      <h2 id="today-question" tabIndex={-1} className="outline-none vvue-type-memory-name mb-[22px] mt-2.5 px-1 text-[21px]">{question.prompt}</h2>
      <ActionLink href={`/taste-note/question/${round.id}`} prefetch={false} className="w-full">{resume?'이어서 답하기':'답하러 가기'}</ActionLink>
    </div>
  </dialog>;
}
