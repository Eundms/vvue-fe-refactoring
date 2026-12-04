'use client';

import {useEffect, useMemo, useState} from 'react';
import {usePathname} from 'next/navigation';
import {useSetAtom} from 'jotai';
import useSWR from 'swr';
import {IoStar} from 'react-icons/io5';
import VisitMap from '@components/VisitMap';
import ImageCarousel from '@components/atoms/carousel/ImageCarousel';
import ImageView from '@components/atoms/image/ImageView';
import {getUserInfoApi} from 'apis/userApi';
import {editMemoryNote, getEachMemoryApi} from 'apis/memoryApi';
import {headerMemoryAtom} from 'stores/headerStore';

function Note({value, save}: {value: string; save?: (text: string) => Promise<void>}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (draft === null || !save) return (
    <div className="min-w-0 flex-1">
      <p className="whitespace-pre-wrap break-words">{value}</p>
      {save && <button className="py-2 text-sm text-navy-600" onClick={() => {setError(''); setDraft(value ?? '');}}>수정</button>}
    </div>
  );
  return <form className="min-w-0 flex-1" onSubmit={async event => {
    event.preventDefault();
    if (!draft.trim() || busy) return;
    setBusy(true);
    setError('');
    try {await save(draft.trim()); setDraft(null);}
    catch {setError('저장하지 못했어요. 다시 시도해 주세요.');}
    finally {setBusy(false);}
  }}>
    <textarea autoFocus aria-label="내 추억 글 수정" className="w-full rounded-lg border p-2" value={draft}
      maxLength={255} disabled={busy} onChange={event => setDraft(event.target.value)}/>
    <div className="flex gap-4 py-2 text-sm">
      <button type="button" disabled={busy} onClick={() => setDraft(null)}>취소</button>
      <button className="text-navy-600" disabled={busy || !draft.trim()}>저장</button>
    </div>
    {error && <p role="alert">{error}</p>}
  </form>;
}

export default function DetailMemoryPage() {
  const id = usePathname().split('/')[2];
  const {data: viewer} = useSWR('myInfo', getUserInfoApi);
  const {data, mutate} = useSWR(id, () => getEachMemoryApi(Number(id)));
  const [selectedCard, setSelectedCard] = useState('');
  const setHeader = useSetAtom(headerMemoryAtom);
  useEffect(() => { setHeader(data?.scheduleInfo?.name || ''); }, [data?.scheduleInfo?.name, setHeader]);
  const stops = useMemo(() => (data?.placeMemories ?? []).map(({place}) => {
    const lat = place.y?.trim() ? Number(place.y) : NaN;
    const lng = place.x?.trim() ? Number(place.x) : NaN;
    return Number.isFinite(lat) && Number.isFinite(lng)
      ? {name:place.placeName, lat, lng} : {name:place.placeName};
  }), [data?.placeMemories]);
  const cardId = (placeId: string) => `memory-${id}-place-${placeId}`;
  function saveOwn(kind: 'day' | 'place', entry: {id: number; user: {id: number}}) {
    if (entry.user.id !== viewer?.data.id) return;
    return async (text: string) => {
      await editMemoryNote(Number(id), kind, entry.id, text);
      await mutate();
    };
  }
  function selectStop(index: number) {
    const place = data?.placeMemories[index]?.place;
    if (!place) return;
    const target = cardId(place.id);
    const card = document.getElementById(target);
    if (!card) return;
    setSelectedCard(target);
    card.focus({preventScroll:true});
    card.scrollIntoView({block:'start', behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }
  return (
    <main className="vvue-scroll h-full overflow-y-auto bg-navy-50 p-4">
      <section aria-labelledby="day-notes" className="my-4">
        <h2 id="day-notes" className="mb-2 text-xl" style={{fontFamily:'Jua, sans-serif'}}>이날의 소감</h2>
        <div className="space-y-2">
          {data?.userMemories?.map(entry => (
            <article key={entry.id} className="rounded-xl bg-white p-3">
              <div className="flex items-center gap-2">
                {entry.user.picture && <ImageView src={entry.user.picture.url} alt="" isUserProfile/>}
                <strong>{entry.user.nickname}</strong>
              </div>
              <div className="mt-2 flex items-start gap-3">
                <Note value={entry.comment} save={saveOwn('day', entry)}/>
                {entry.picture && <div className="w-20 shrink-0"><ImageView src={entry.picture.url} alt={entry.user.nickname + '의 대표 사진'}/></div>}
              </div>
            </article>
          ))}
        </div>
      </section>
      <section aria-labelledby="place-notes">
        <div className="mb-3 rounded-xl bg-white p-3">
          <h2 id="place-notes" className="text-lg" style={{fontFamily:'Jua, sans-serif'}}>장소별 추억</h2>
          {stops.some(stop => stop.lat != null) && <div className="mt-2"><VisitMap stops={stops} compact onSelectStop={selectStop}
            selectedIndex={data?.placeMemories.findIndex(({place}) => cardId(place.id) === selectedCard)} /></div>}
        </div>
        {data?.placeMemories?.map(({place, pictures, comments}, index) => (
          <article key={place.id} id={cardId(place.id)} tabIndex={-1} aria-labelledby={cardId(place.id)+'-title'}
            aria-current={selectedCard === cardId(place.id) ? 'true' : undefined}
            className="mb-3 scroll-mt-3 space-y-3 rounded-xl bg-white p-3 outline-none aria-[current=true]:ring-2 aria-[current=true]:ring-navy-200">
            <h3 id={cardId(place.id)+'-title'} className="flex items-center gap-2 font-bold">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy-600 text-sm leading-none text-white" style={{fontFamily:'Jua, sans-serif'}}>{index + 1}</span>
              {place.placeName}
            </h3>
            {pictures.length > 0 && <ImageCarousel pictures={pictures}/>}
            {comments.map(comment => (
              <div key={comment.id}>
                <div className="flex items-center gap-2">
                  {comment.user.picture && <ImageView src={comment.user.picture.url} alt="" isUserProfile/>}
                  <strong>{comment.user.nickname}</strong>
                  {comment.rating > 0 && <span aria-label={comment.user.nickname + '의 별점 ' + comment.rating + '점'} className="ml-auto flex items-center gap-1">
                    <IoStar aria-hidden="true" className="text-yellow-400"/>{comment.rating}
                  </span>}
                </div>
                <Note value={comment.comment} save={saveOwn('place', comment)}/>
              </div>
            ))}
          </article>
        ))}
      </section>
    </main>
  );
}
