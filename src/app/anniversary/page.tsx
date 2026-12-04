'use client';

import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useState} from 'react';
import useSWR from 'swr';
import {IoArrowBack, IoCheckmarkCircle} from 'react-icons/io5';
import {getMarriedInfoApi} from 'apis/marriedApi';
import {getEachMemoryApi, PlaceProps} from 'apis/memoryApi';
import {usePaired} from 'context/CoupleGate';
import ImageView from '@components/atoms/image/ImageView';
import ScheduleCreateForm from '@components/ScheduleCreateForm';
import {revisitStop, useAnniversary} from './anniversary';

export default function AnniversaryPage() {
  const paired = usePaired();
  const router = useRouter();
  const {data: couple, error} = useSWR(paired ? 'anniversary-current-couple' : null, async () => {
    const res = await getMarriedInfoApi();
    if (res.status !== 200) throw Error();
    return res.data;
  });
  const event = useAnniversary(couple?.marriedDay, couple?.id);
  const {data: memories, error: loadError} = useSWR(paired && event.ids?.length
    ? ['anniversary-stories', couple?.id, ...event.ids] : null, async () => Promise.all(event.ids!.map(async id => {
      const memory = await getEachMemoryApi(id);
      if (!memory?.scheduleInfo) throw Error();
      return memory;
    })));
  const [choices, setChoices] = useState<string[]>([]);
  const [planning, setPlanning] = useState(false);
  const stops = new Map<string,PlaceProps>();
  memories?.forEach(m => m.placeMemories.forEach(({place}) => stops.set(place.id,place)));
  const selected = Array.from(stops.values()).filter(place => choices.includes(place.id));
  const ready = paired && event.dates && memories?.length;
  const message = error || event.error || loadError ? '추억을 불러오지 못했어요. 잠시 후 다시 열어 주세요.'
    : !paired || (couple && event.clockReady && (!event.dates || event.ids?.length === 0))
      ? '지금은 열려 있는 기념일 추억이 없어요.' : '그날의 추억을 불러오고 있어요.';
  return <main className="relative flex h-full flex-col bg-white text-navy-900">
    <header className="flex shrink-0 items-center gap-3 border-b px-3 py-2">
      {planning ? <button onClick={()=>setPlanning(false)} aria-label="추억으로 돌아가기" className="p-3"><IoArrowBack/></button>
        : <Link href="/main" aria-label="홈으로" className="p-3"><IoArrowBack/></Link>}
      <h1 className="font-semibold">{planning ? '올해 결혼기념일 일정' : '그때 우리'}</h1>
    </header>
    {ready && planning ? <ScheduleCreateForm name="결혼기념일" date={event.dates!.current}
      places={selected.map(revisitStop)} onSaved={date=>router.push('/calendar?date='+date)}/>
    : <div className="vvue-scroll flex-1 overflow-y-auto px-5 py-5">
      {!ready ? <p role="status">{message}</p> : <>
        <p className="mb-1 text-sm text-gray-600">{event.dates!.previous.replaceAll('-', '. ')}</p>
        <h2 className="mb-6 text-2xl" style={{fontFamily:'Jua, sans-serif'}}>작년 결혼기념일</h2>
        {memories!.map(memory => <section key={memory.id} className="mb-8 space-y-4">
          <h3 className="font-bold">{memory.scheduleInfo.name}</h3>
          {memory.userMemories.map(note => <div key={note.id} className="space-y-2">
            {note.picture?.url && <ImageView src={note.picture.url} alt={note.user.nickname+'의 기념일 사진'}/>}
            {note.comment && <p className="whitespace-pre-wrap break-words"><strong>{note.user.nickname}</strong>　{note.comment}</p>}
          </div>)}
          {memory.placeMemories.map(({place,pictures,comments}, i) => <article key={place.id} className="space-y-3 rounded-2xl bg-navy-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-semibold">{i+1}. {place.placeName}</h4>
              <button type="button" aria-label={place.placeName+' 올해 일정에 담기'} aria-pressed={choices.includes(place.id)}
                onClick={()=>setChoices(prev=>prev.includes(place.id) ? prev.filter(id=>id!==place.id) : [...prev,place.id])}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 text-sm text-navy-700">
                {choices.includes(place.id) ? <><IoCheckmarkCircle/> 담았어요</> : '+ 담기'}
              </button>
            </div>
            {pictures.length>0 && <div className="flex snap-x gap-2 overflow-x-auto">{pictures.map((pic,j)=><div key={pic.id} className="w-4/5 shrink-0 snap-start">
              <ImageView src={pic.url} alt={place.placeName+' 사진 '+(j+1)}/>
            </div>)}</div>}
            {comments.filter(c=>c.comment).map(c=><p key={c.id} className="whitespace-pre-wrap break-words text-sm"><strong>{c.user.nickname}</strong>　{c.comment}</p>)}
          </article>)}
        </section>)}
        {stops.size>0 && <button disabled={!selected.length} onClick={()=>setPlanning(true)}
          className="w-full rounded-xl bg-navy-600 py-3 font-semibold text-white disabled:opacity-40">올해도 여기 갈까?{selected.length>0 && ' · '+selected.length+'곳'}</button>}
      </>}
    </div>}
  </main>;
}
