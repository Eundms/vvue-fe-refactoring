'use client';

import {useEffect, useMemo, useState} from 'react';
import dynamic from 'next/dynamic';
import type {PhotoSelection} from '@components/memory/MemoryPhotoViewer';
import MemoryLetter from '@components/memory/MemoryLetter';
import {useRouter,usePathname} from 'next/navigation';
import {useSetAtom} from 'jotai';
import useSWR from 'swr';
import ActionIconButton from '@components/atoms/button/ActionIconButton';
import {IoStar} from 'react-icons/io5';
import VisitMap from '@components/VisitMap';
import ImageCarousel from '@components/atoms/carousel/ImageCarousel';
import {PhotoScope} from '@components/atoms/image/StoredImage';
import ImageView from '@components/atoms/image/ImageView';
import {getCalendarDayData} from 'apis/schedulesApi';
import {memoryEntry} from 'utils/memoryEntry';
import {getUserInfoApi} from 'apis/userApi';
import {dayMoods, getEachMemoryApi} from 'apis/memoryApi';
import {headerMemoryAtom} from 'stores/headerStore';

const MemoryPhotoViewer = dynamic(() => import('@components/memory/MemoryPhotoViewer'));

function validId(id?: number): id is number {
  return id != null && Number.isSafeInteger(id) && id > 0;
}

export default function DetailMemoryPage() {
  const router=useRouter();
  const id = usePathname().split('/')[2];
  const {data: viewer, error: viewerError, mutate: refreshViewer} = useSWR('myInfo', getUserInfoApi);
  const {data} = useSWR(id, () => getEachMemoryApi(Number(id)));
  const [photo, setPhoto] = useState<PhotoSelection>();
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
  const viewerId = viewer?.data?.id;
  const viewerFailed = viewerError || (viewer && !validId(viewerId));
  const canEdit = validId(viewerId) && data?.userMemories?.some(entry => entry.user.id === viewerId);
  const schedule = data?.scheduleInfo;
  // Deleted schedules can still have album entries. Check the exact active visit before adding.
  const visitKey = data && schedule && validId(viewerId) && !viewerError && !canEdit && !data?.letterSender &&
    validId(data.id) && data.id === Number(id) && validId(schedule.id) && schedule.date
    ? {type:'memory-visit', viewerId, memoryId:data.id, scheduleId:schedule.id, date:schedule.date}
    : null;
  const {data: day, error: visitError, mutate: refreshVisit} = useSWR(
    visitKey, ({date}) => getCalendarDayData(date)
  );
  const visit = !visitError ? day?.schedules.find(v => v.wroteMemory === false &&
    v.memoryId === data?.id && v.scheduleResDto.id === schedule?.id &&
    v.scheduleResDto.curDate === schedule?.date) : undefined;
  const entry = canEdit
    ? {action:'edit' as const, label:'내 추억 수정', href:`/memory/${id}/edit`}
    : memoryEntry(visit);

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
  if (data?.letterSender) return <MemoryLetter letter={{id:data.id,title:data.scheduleInfo.name,
    date:data.scheduleInfo.date,sender:data.letterSender}} close={()=>router.replace('/myvvue')}/>;
  return (
    <PhotoScope key={id}>
    <main className="vvue-scroll h-full overflow-y-auto bg-navy-50 p-4">
      <section aria-labelledby="day-notes" className="my-4">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 id="day-notes" className="vvue-type-section">우리의 하루, 서로의 한마디</h2>
          {entry ? <ActionIconButton {...entry} /> : (viewerFailed || visitError) &&
            <ActionIconButton action="reload" label="작성 권한 다시 확인"
              onClick={() => void (viewerFailed ? refreshViewer() : refreshVisit())} />}
        </div>
        <div className="space-y-2">
          {data?.userMemories?.map(entry => (
            <article key={entry.id} className="rounded-xl bg-white p-3">
              <div className="flex items-center gap-2">
                {entry.user.picture && <ImageView src={entry.user.picture.url} alt="" isUserProfile/>}
                <strong className="min-w-0 break-words">{entry.user.nickname}</strong>
                {entry.mood && dayMoods[entry.mood] && <span role="img" aria-label={dayMoods[entry.mood].label}>{dayMoods[entry.mood].emoji}</span>}
              </div>
              {(entry.comment || entry.picture) && <div className="mt-2 flex items-start gap-3">
                <p className="min-w-0 flex-1 whitespace-pre-wrap break-words">{entry.comment}</p>
                {entry.picture && <button className="w-20 shrink-0 rounded-lg" aria-haspopup="dialog"
                  aria-label={entry.user.nickname + '의 대표 사진 크게 보기'}
                  onClick={()=>setPhoto({pictures:[entry.picture!], index:0, title:entry.user.nickname + '의 대표 사진'})}>
                  <ImageView src={entry.picture.url} alt={entry.user.nickname + '의 대표 사진'}/>
                </button>}
              </div>}
            </article>
          ))}
        </div>
      </section>
      <section aria-labelledby="place-notes">
        <div className="mb-3 rounded-xl bg-white p-3">
          <h2 id="place-notes" className="vvue-type-section">장소별 추억</h2>
          {stops.some(stop => stop.lat != null) && <div className="mt-2"><VisitMap stops={stops} compact onSelectStop={selectStop}
            selectedIndex={data?.placeMemories.findIndex(({place}) => cardId(place.id) === selectedCard)} /></div>}
        </div>
        {data?.placeMemories?.map(({place, pictures, comments}, index) => (
          <article key={place.id} id={cardId(place.id)} tabIndex={-1} aria-labelledby={cardId(place.id)+'-title'}
            aria-current={selectedCard === cardId(place.id) ? 'true' : undefined}
            className="mb-3 scroll-mt-3 space-y-3 rounded-xl bg-white p-3 outline-none aria-[current=true]:ring-2 aria-[current=true]:ring-navy-200">
            <h3 id={cardId(place.id)+'-title'} className="flex items-center gap-2 font-bold">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy-600 text-sm leading-none text-white font-semibold">{index + 1}</span>
              {place.placeName}
            </h3>
            {pictures.length > 0 && <ImageCarousel pictures={pictures} title={place.placeName}
              onOpen={index=>setPhoto({pictures, index, title:place.placeName})}/>}
            {comments.map(comment => (
              <div key={comment.id}>
                <div className="flex items-center gap-2">
                  {comment.user.picture && <ImageView src={comment.user.picture.url} alt="" isUserProfile/>}
                  <strong>{comment.user.nickname}</strong>
                  {comment.rating > 0 && <span aria-label={comment.user.nickname + '의 별점 ' + comment.rating + '점'} className="ml-auto flex items-center gap-1">
                    <IoStar aria-hidden="true" className="text-yellow-400"/>{comment.rating}
                  </span>}
                </div>
                <p className="whitespace-pre-wrap break-words">{comment.comment}</p>
              </div>
            ))}
          </article>
        ))}
      </section>
      {photo && <MemoryPhotoViewer selection={photo} close={()=>setPhoto(undefined)}/>}
    </main>
    </PhotoScope>
  );
}
