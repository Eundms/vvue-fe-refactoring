'use client';
import moment from 'moment-timezone';
import {useEffect, useState} from 'react';
import {useSearchParams} from 'next/navigation';
import {getCalendarDayData, stopsFor, type ScheduleTotalProps} from 'apis/schedulesApi';
import MemoryEditor from '@components/memory/MemoryEditor';
import {ActionButton} from '@components/atoms/button/ActionButton';

function VisitDraft({id, date}: {id:number; date:string}) {
  const [visit,setVisit] = useState<ScheduleTotalProps | null>();
  const [attempt,retry] = useState(0);
  useEffect(()=>{
    let active = true;
    getCalendarDayData(date).then(day=>{
      const match = day.schedules.find(v=>v.scheduleResDto.id===id && v.scheduleResDto.curDate===date);
      if (active) setVisit(match ?? null);
    }).catch(()=>{if (active) setVisit(null)});
    return ()=>{active=false};
  },[id,date,attempt]);
  if (visit === undefined) return <p className="p-4">일정을 불러오고 있어요.</p>;
  if (!visit) return <div className="p-4"><p>이날의 일정을 확인할 수 없어요.</p>
    <ActionButton variant="quiet" onClick={()=>{setVisit(undefined);retry(n=>n+1)}}>다시 불러오기</ActionButton></div>;
  const schedule = visit.scheduleResDto;
  return <MemoryEditor firstWriter={!visit.memoryId} occurrenceId={schedule.occurrenceId} scheduleId={id} scheduleName={schedule.scheduleName}
    scheduleDate={date} places={stopsFor(schedule)}/>;
}

export default function CreateMemoryPage() {
  const params = useSearchParams();
  const id = Number(params.get('scheduleId'));
  const date = params.get('scheduleDate') ?? moment().tz('Asia/Seoul').format('YYYY-MM-DD');
  if (!Number.isSafeInteger(id) || id<=0) return <p className="p-4">일정을 확인해 주세요.</p>;
  return <VisitDraft key={id+':'+date} id={id} date={date}/>;
}
