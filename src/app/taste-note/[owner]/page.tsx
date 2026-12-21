'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { IoChatbubblesOutline, IoChevronBack, IoChevronForward, IoSearchOutline } from 'react-icons/io5';
import { ActionButton } from '@components/atoms/button/ActionButton';
import { getNotes, TasteError, type NoteOwner, type TasteRound } from 'apis/tasteApi';
import heart from 'assets/HeartIcon.png';
import { findNotes, ownerAnswer } from '../answers';
import { AnswerContent, Topic } from '../QuestionParts';
import { TasteScreen, TasteStatus, useTasteBack, useTasteData } from '../TasteScreen';
import styles from '../taste.module.css';

export default function NotePage() {
  const {owner} = useParams();
  const origin = Number(useSearchParams().get('round'));
  const originId = Number.isSafeInteger(origin) && origin > 0 ? origin : undefined;
  const back = useTasteBack(originId ? '/taste-note/question/' + originId
    : owner === 'partner' ? '/myvvue/profile/partner' : '/myvvue/profile');
  const valid = owner === 'me' || owner === 'partner';
  const {data, error, unavailable, refetch} = useTasteData('notes:' + owner, async userId => {
    if (!valid) throw new TasteError(404);
    const rounds = await getNotes(owner);
    if (rounds.some(r => r.me.id !== userId || r.marriedId !== rounds[0].marriedId)) throw new TasteError(404);
    return findNotes(rounds, owner, '');
  });
  if (!valid || !data) return <TasteStatus title="취향 노트" unavailable={unavailable} error={error} retry={refetch} onBack={back}/>;
  const title = owner === 'me' ? '내 취향 노트' : (data[0]?.partner.nickname ?? '상대방') + '의 취향 노트';
  if (!data.length) return <TasteScreen title={title} onBack={back}>
    <p role="status" className="grid h-full place-items-center p-4 text-center text-sm text-gray-700">둘이 답한 질문이 여기에 쌓여요</p>
  </TasteScreen>;
  const key = `vvue:taste:book:${data[0].me.id}:${data[0].marriedId}:${owner}:${originId ?? 'profile'}`;
  return <Notebook key={key} storageKey={key} initialId={originId} owner={owner} rounds={data} title={title} onBack={back}/>;
}

// Remember the page for the return trip only. Keep the search term out of URLs.
function bookmark(key: string, initialId: number) {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (Number.isSafeInteger(value?.id) && typeof value.term === 'string') {
      return {id: Number(value.id), term: String(value.term)};
    }
  } catch { /* Ignore obsolete or unavailable storage. */ }
  return {id: initialId, term: ''};
}

function Notebook({rounds, owner, title, onBack, storageKey, initialId}: {
  rounds: TasteRound[];
  owner: NoteOwner;
  title: string;
  onBack: () => void;
  storageKey: string;
  initialId?: number;
}) {
  const first = initialId ?? rounds[0].id;
  const [{id, term}, setPage] = useState(() => bookmark(storageKey, first));
  const [searching, setSearching] = useState(!!term);
  const search = useRef<HTMLInputElement>(null);
  const start = useRef<{x: number; y: number}>();
  const notes = findNotes(rounds, owner, term);
  const index = Math.max(0, notes.findIndex(r => r.id === id));
  const current = notes[index];

  useEffect(() => {
    try { sessionStorage.removeItem(storageKey); } catch { /* Optional storage. */ }
  }, [storageKey]);

  function show(offset: number) {
    const next = notes[index + offset];
    if (next) setPage({id: next.id, term});
  }

  const action = <button className="absolute right-3 grid h-11 w-11 place-items-center text-navy-700"
    type="button" aria-label="취향 찾기" aria-expanded={searching} onClick={() => {
      if (searching) setPage({id: current?.id ?? first, term: ''});
      setSearching(!searching);
    }}>
    <IoSearchOutline size={20} aria-hidden/>
  </button>;

  return <TasteScreen title={title} action={action} onBack={onBack}>
    <section className="flex min-h-full flex-col">
      {searching && <input ref={search} autoFocus type="search" aria-label="취향 검색" placeholder="질문, 답, 한마디 검색"
        className="mx-4 mt-4 min-h-[44px] rounded-xl border border-navy-100 px-3" value={term}
        onChange={event => setPage({id: 0, term: event.target.value})}/>}
      {!current ? <div className="m-auto p-5 text-center text-sm text-gray-700">
        <p role="status">이 단어가 담긴 답은 아직 없어요.</p>
        <ActionButton variant="quiet" onClick={() => {
          setPage({id: first, term: ''});
          search.current?.focus();
        }}>검색어 지우기</ActionButton>
      </div> : <div className={styles.album}>
        <Link className={styles.paper} href={`/taste-note/question/${current.id}?from=${owner}`}
          onClick={() => {
            try { sessionStorage.setItem(storageKey, JSON.stringify({term, id: current.id})); }
            catch { /* Opening the answer still works without storage. */ }
          }}
          onTouchStart={({touches}) => {
            start.current = touches.length === 1 ? {x: touches[0].clientX, y: touches[0].clientY} : undefined;
          }}
          onTouchEnd={({changedTouches}) => {
            if (!start.current) return;
            const dx = changedTouches[0].clientX - start.current.x;
            const dy = changedTouches[0].clientY - start.current.y;
            start.current = undefined;
            if (Math.abs(dx) > Math.max(45, Math.abs(dy))) show(dx < 0 ? 1 : -1);
          }}>
          <span className={styles.ribbon}><Image src={heart} alt="" width={20} height={20} unoptimized/></span>
          <Topic round={current}/>
          <h2 className="vvue-type-memory-name">{current.question.noteTitle}</h2>
          <AnswerContent answer={ownerAnswer(current, owner)!} question={current.question} card/>
          <span className="mt-8 flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-navy-50 text-sm font-semibold text-navy-700">
            <IoChatbubblesOutline size={18} aria-hidden/>둘의 답 보기<IoChevronForward size={13} aria-hidden/>
          </span>
        </Link>
        {notes.length > 1 && <nav className={styles.controls} aria-label="취향 노트 넘기기">
          <button type="button" aria-label="이전 기록" disabled={index === 0} onClick={() => show(-1)}>
            <IoChevronBack aria-hidden/>
          </button>
          <span className="flex items-center gap-[7px] text-sm tabular-nums text-navy-700" role="status"
            aria-label={`${index + 1} / ${notes.length}, ${current.question.noteTitle}`}>
            {notes.length > 10 ? `${index + 1} / ${notes.length}` :
              notes.map((r, i) => <i key={r.id} className={'h-1.5 w-1.5 rounded-full ' + (i === index ? 'bg-navy-600' : 'bg-gray-300')}/>)}
          </span>
          <button type="button" aria-label="다음 기록" disabled={index === notes.length - 1} onClick={() => show(1)}>
            <IoChevronForward aria-hidden/>
          </button>
        </nav>}
      </div>}
    </section>
  </TasteScreen>;
}
