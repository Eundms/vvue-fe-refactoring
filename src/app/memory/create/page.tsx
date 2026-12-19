'use client';
import {getEachMemoryApi, type PlaceProps} from 'apis/memoryApi';
import moment from 'moment-timezone';
import {useEffect, useState} from 'react';
import {useSearchParams} from 'next/navigation';
import {getCalendarDayData, stopsFor, type ScheduleTotalProps} from 'apis/schedulesApi';
import {getUserInfoApi} from 'apis/userApi';
import {openDraftStore,draftTransaction,visitDraftKey} from '@components/memory/visitDraftStore';
import MemoryEditor, {type DraftSession} from '@components/memory/MemoryEditor';
import {ActionButton} from '@components/atoms/button/ActionButton';

function VisitDraft({id, date}: {id:number; date:string}) {
  const placeId = useSearchParams().get('place');
  const [selected,setSelected] = useState<PlaceProps>();
  const [visit,setVisit] = useState<ScheduleTotalProps | null>();
  const [session,setSession]=useState<DraftSession | null>(null);
  const [attempt,retry] = useState(0);
  useEffect(()=>{
    let active = true;
    Promise.all([getCalendarDayData(date),getUserInfoApi()]).then(async ([day,viewer])=>{
      const match = day.schedules.find(v=>v.scheduleResDto.id===id && v.scheduleResDto.curDate===date);
      if (!active) return;
      if (placeId && match?.memoryId && !match.wroteMemory) {
        const detail = await getEachMemoryApi(match.memoryId);
        if (!active) return;
        const target = detail.placeMemories?.find(row => row.place.id === placeId);
        if (!target || detail.letterSender) { setVisit(null); return; }
        setSelected(target.place);
      }
      let draft:DraftSession | null=null;
      if(match && Number.isSafeInteger(viewer.data.id)) {
        const key=visitDraftKey(viewer.data.id,match.scheduleResDto.marriedId,id,date);
        try {
          const db=await openDraftStore();
          if (match.wroteMemory) await draftTransaction(db,'readwrite',store=>store.delete(key));
          else draft={db,key,restored:await draftTransaction(db,'readonly',store=>store.get(key))};
        } catch { /* Keep the online form usable when device storage is unavailable. */ }
      }
      if(active){setSession(draft);setVisit(match ?? null);}
    }).catch(()=>{if (active) setVisit(null)});
    return ()=>{active=false};
  },[id,date,attempt,placeId]);
  if (visit === undefined) return <p className="p-4">일정을 불러오고 있어요.</p>;
  if (!visit) return <div className="p-4"><p>이날의 일정을 확인할 수 없어요.</p>
    <ActionButton variant="quiet" onClick={()=>{setVisit(undefined);retry(n=>n+1)}}>다시 불러오기</ActionButton></div>;
  const schedule = visit.scheduleResDto;
  if (visit.wroteMemory && visit.memoryId) return <div className="p-4"><p>이미 저장한 추억이에요.</p>
    <a href={'/memory/'+visit.memoryId}>추억 보기</a></div>;
  return <MemoryEditor selectedPlace={selected} draftSession={session} firstWriter={!visit.memoryId} occurrenceId={schedule.occurrenceId} scheduleId={id} scheduleName={schedule.scheduleName}
    scheduleDate={date} places={stopsFor(schedule)}/>;
}

export default function CreateMemoryPage() {
  const params = useSearchParams();
  const id = Number(params.get('scheduleId'));
  const date = params.get('scheduleDate') ?? moment().tz('Asia/Seoul').format('YYYY-MM-DD');
  if (!Number.isSafeInteger(id) || id<=0) return <p className="p-4">일정을 확인해 주세요.</p>;
  return <VisitDraft key={id+':'+date+':'+params.get('place')} id={id} date={date}/>;
}
