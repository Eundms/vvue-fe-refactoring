'use client';
import { ActionLink } from '@components/atoms/button/ActionButton';
import {useParams} from 'next/navigation';
import {IoPencilOutline} from 'react-icons/io5';

import {getUserInfoApi} from 'apis/userApi';
import Loading from '@components/atoms/loading/Loading';
import ScheduleUnavailable from '@components/ScheduleUnavailable';
import ActionIconButton from '@components/atoms/button/ActionIconButton';
import {useSearchParams} from 'next/navigation';
import useSWR from 'swr';
import ScheduleDeleteDialog from '@components/organisms/modalWithButtons/ScheduleDeleteDialog';
import {useMemo, useState} from 'react';
import VisitMap from '@components/VisitMap';
import StopAddress from '@components/StopAddress';
import {useDraftLabel} from '@components/memory/useDraftLabel';
import {memoryEntry} from 'utils/memoryEntry';
import {getCalendarDayData, getEachScheduleApi, stopsFor} from 'apis/schedulesApi';

export default function ScheduleDetail() {
  const [deleting,setDeleting] = useState(false);
  const params = useParams();
  const date = useSearchParams().get('date');
  const {data, isLoading, isValidating, mutate} = useSWR(['schedule-detail',params.id,date], () => getEachScheduleApi(Number(params.id),date), {revalidateOnMount:true, dedupingInterval:0});
  const stops = useMemo(() => data?.id ? stopsFor(data) : [], [data]);
  const visitDate = date || data?.scheduleDate;
  const {data: day} = useSWR(visitDate && data?.id ? ['daily-schedules', visitDate] : null,
    () => getCalendarDayData(visitDate!));
  const visit = day?.schedules.find(visit =>
    visit.scheduleResDto.id === data?.id && visit.scheduleResDto.curDate === visitDate);
  const {data: viewer} = useSWR(data?.personalOwnerId ? 'myInfo' : null, getUserInfoApi);
  const canEdit = data?.personalOwnerId == null || data.personalOwnerId === viewer?.data.id;
  const entry=memoryEntry(visit);
  const resume=useDraftLabel(visit);
  if (isLoading || (!data?.id && isValidating)) return <Loading label="일정을 불러오는 중이에요." />;
  if (!data?.id) return <ScheduleUnavailable date={date} retry={()=>void mutate()} />;
  const cycle = data.repeatCycle === 'YEARLY' ? '매년 반복' : ['MONTHLY','MONTLY'].includes(data.repeatCycle) ? '매달 반복' : '반복 없음';
  return <main className="flex h-full min-h-0 flex-col bg-white">
    <div className="vvue-scroll min-h-0 flex-1 px-4 py-5">
      <header className="mb-5 flex items-start justify-between gap-3">
        <div><h1 className="break-words text-navy-900 vvue-type-title">{data.scheduleName}</h1>
          <p className="mt-1 text-sm text-[#687282]"><time>{date || data.scheduleDate}</time> · {data.startTime || '종일'}{data.endTime && ' ~ '+data.endTime} · {cycle}{data.ownerNickname && ' · '+data.ownerNickname}</p>
        </div>
        {canEdit && <div className="flex">
        <ActionIconButton action="edit" label="일정 수정" href={`/d-day/${data.id}/edit`} />
        {data.dateType === 'NORMAL' && <ActionIconButton action="delete" label="일정 삭제" onClick={()=>setDeleting(true)} />}
        </div>}
      </header>
      {deleting && <ScheduleDeleteDialog id={data.id} repeating={data.repeatCycle !== 'NONREPEAT'} onClose={()=>setDeleting(false)}
        onDeleted={()=>window.location.replace('/calendar?date='+encodeURIComponent(date || data.scheduleDate))}/>}
      <section aria-labelledby="planned-heading">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 id="planned-heading" className="vvue-type-section">방문 예정 장소</h2>
          {canEdit && visitDate && data.repeatCycle !== 'NONREPEAT' && (
            <ActionLink variant="quiet" href={`/d-day/${data.id}/edit?date=${encodeURIComponent(visitDate)}`}>
              이날 장소 수정
            </ActionLink>
          )}
        </div>
        {stops.some(p => p.lat != null && p.lng != null) && <VisitMap stops={stops}/>}
        {stops.length ? <ol className="divide-y divide-navy-50">{stops.map((stop,i) =>
          <li key={i} className="flex items-start gap-2 py-3"><span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy-600 text-sm text-white font-semibold">{i+1}</span>
            <div><strong className="text-sm text-navy-900">{stop.name}</strong><StopAddress stop={stop} showActions/>
            {stop.memo && <p className="mt-1 whitespace-pre-wrap text-sm">{stop.memo}</p>}</div>
          </li>)}</ol> : <p className="text-sm text-[#687282]">아직 정해둔 장소가 없어요.</p>}
      </section>
    </div>
    {entry && (
      <footer className="shrink-0 border-t border-navy-50 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <ActionLink className="h-12 w-full" href={entry.href}>
          <IoPencilOutline aria-hidden="true" size={20}/>
          {resume ? "이어서 쓰기" : entry.label}
        </ActionLink>
      </footer>
    )}
  </main>;
}
