'use client';
import {useParams} from 'next/navigation';

import Loading from '@components/atoms/loading/Loading';
import ScheduleUnavailable from '@components/ScheduleUnavailable';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {IoPencilOutline} from 'react-icons/io5';
import useSWR from 'swr';
import {useMemo} from 'react';
import VisitMap from '@components/VisitMap';
import StopAddress from '@components/StopAddress';
import {getEachScheduleApi, stopsFor} from 'apis/schedulesApi';

export default function ScheduleDetail() {
  const params = useParams<{id: string}>();
  const date = useSearchParams().get('date');
  const {data, isLoading, isValidating, mutate} = useSWR(['schedule-detail',params.id,date], () => getEachScheduleApi(Number(params.id),date), {revalidateOnMount:true});
  const stops = useMemo(() => data?.id ? stopsFor(data) : [], [data]);
  if (isLoading || (!data?.id && isValidating)) return <Loading label="일정을 불러오는 중이에요." />;
  if (!data?.id) return <ScheduleUnavailable date={date} retry={()=>void mutate()} />;
  const cycle = data.repeatCycle === 'YEARLY' ? '매년 반복' : ['MONTHLY','MONTLY'].includes(data.repeatCycle) ? '매달 반복' : '반복 없음';
  return <main className="vvue-scroll h-full overflow-y-auto bg-white px-4 py-5" style={{fontFamily:'Pretendard, sans-serif'}}>
    <header className="mb-5 flex items-start justify-between gap-3">
      <div><h1 className="break-words text-xl text-navy-900" style={{fontFamily:'Jua, sans-serif'}}>{data.scheduleName}</h1>
        <p className="mt-1 text-sm text-[#687282]"><time>{date || data.scheduleDate}</time> · {cycle}</p></div>
      <Link href={`/d-day/${data.id}/edit`} aria-label="일정 수정" title="일정 수정"
        className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-navy-700 hover:bg-navy-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy-500">
        <IoPencilOutline size={18} aria-hidden="true" />
      </Link>
    </header>
    <section aria-labelledby="planned-heading">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 id="planned-heading" style={{fontFamily:'Jua, sans-serif'}}>방문 예정 장소</h2>
        {date && data.repeatCycle !== 'NONREPEAT' && (
          <Link href={`/d-day/${data.id}/edit?date=${encodeURIComponent(date)}`}
            className="inline-flex min-h-[44px] items-center rounded-lg px-2 text-sm text-navy-700 focus-visible:outline">
            이날 장소 수정
          </Link>
        )}
      </div>
      {stops.some(p => p.lat != null && p.lng != null) && <VisitMap stops={stops}/>}
      {stops.length ? <ol className="divide-y divide-navy-50">{stops.map((stop,i) =>
        <li key={i} className="flex items-start gap-2 py-3"><span aria-hidden="true" style={{fontFamily:'Jua, sans-serif'}} className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy-600 text-sm text-white">{i+1}</span>
          <div><strong className="text-sm text-navy-900">{stop.name}</strong><StopAddress stop={stop} showActions/>
          {stop.memo && <p className="mt-1 whitespace-pre-wrap text-sm">{stop.memo}</p>}</div>
        </li>)}</ol> : <p className="text-sm text-[#687282]">아직 정해둔 장소가 없어요.</p>}
    </section>
  </main>;
}
