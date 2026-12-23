'use client';

import {useEffect, useState} from 'react';
import {useParams, useSearchParams} from 'next/navigation';
import moment from 'moment';
import {toast} from 'react-toastify';
import {getUserInfoApi} from 'apis/userApi';
import {getEachScheduleApi, stopsFor, updateScheduleApi, updateVisitPlaces,
  type ScheduleProps, type PlannedStop} from 'apis/schedulesApi';
import Loading from '@components/atoms/loading/Loading';
import ScheduleUnavailable from '@components/ScheduleUnavailable';
import ScheduleOptions, {useScheduleOptions} from '@components/ScheduleOptions';
import PlannedPlaceInputs from '@components/PlannedPlaceInputs';
import {InputItem} from '@components/atoms/item/InputItem';
import {DateItem} from '@components/atoms/item/DateItem';
import {BottomButton} from '@components/atoms/button/BottomButton';

export default function ScheduleEditPage() {
  const id = Number(useParams().id);
  const date = useSearchParams().get('date');
  const [attempt, setAttempt] = useState(0);
  return <ScheduleEditor key={JSON.stringify([id,date,attempt])} id={id} date={date}
    retry={()=>setAttempt(n=>n+1)}/>;
}

function ScheduleEditor({id,date,retry}: {id:number; date:string|null; retry:()=>void}) {
  const options = useScheduleOptions();
  const {load:loadOptions} = options;
  const [original, setOriginal] = useState<ScheduleProps | null>();
  const [name, setName] = useState('');
  const [start, setStart] = useState('');
  const [cycle, setCycle] = useState('');
  const [places, setPlaces] = useState<PlannedStop[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(()=>{
    let active = true;
    async function load() {
      const item = await getEachScheduleApi(id, date);
      if (!item?.id || item.id !== id || (date && item.curDate !== date)) {
        if (active) setOriginal(null);
        return;
      }
      if (item.personalOwnerId != null && (await getUserInfoApi()).data.id !== item.personalOwnerId) {
        if (active) setOriginal(null);
        return;
      }
      if (!active) return;
      loadOptions(item);
      setName(item.scheduleName);
      setStart(item.scheduleDate);
      setCycle(item.repeatCycle);
      setPlaces(stopsFor(item));
      setOriginal(item);
    }
    void load().catch(()=>{if (active) setOriginal(null);});
    return ()=>{active=false;};
  }, [id,date,loadOptions]);

  if (original === null) return <ScheduleUnavailable date={date} retry={retry}/>;
  if (!original) return <Loading label="일정을 불러오는 중이에요."/>;

  const visitDate = date || original.scheduleDate;
  const repeating = original.repeatCycle !== 'NONREPEAT';
  const ruleChanged = start !== original.scheduleDate || cycle !== original.repeatCycle;
  const placesChanged = JSON.stringify(places) !== JSON.stringify(stopsFor(original));
  const scheduleChanged = ruleChanged || name !== original.scheduleName ||
    options.fields.startTime !== (original.startTime || null) || options.fields.endTime !== (original.endTime || null);
  const conflict = repeating && ruleChanged && visitDate !== start && placesChanged;

  const save = async () => {
    if (saving || options.error || conflict) return;
    setSaving(true);
    setError('');
    let savedSchedule = false;
    // A schedule PUT writes stops to the series start, never to a later visit.
    const separateVisit = repeating && !ruleChanged;
    try {
      if (scheduleChanged || (!separateVisit && placesChanged)) {
        const response = await updateScheduleApi(id, {
          ...options.fields, scheduleName:name, scheduleDate:start, repeatCycle:cycle,
          plannedStops: !separateVisit && placesChanged ? places : undefined,
        });
        if (response.status !== 200) throw Error();
        savedSchedule = true;
        setOriginal({...original, ...options.fields, scheduleName:name, scheduleDate:start, repeatCycle:cycle});
      }
      if (separateVisit && placesChanged) {
        const response = await updateVisitPlaces(id, visitDate, places);
        if (response.status !== 200) throw Error();
      }
      const query = separateVisit ? '?date='+encodeURIComponent(visitDate) : '';
      window.location.replace('/d-day/'+id+query);
    } catch {
      setSaving(false);
      if (savedSchedule) setError('일정은 저장했지만 장소를 저장하지 못했어요. 다시 저장해 주세요.');
      else toast.error('일정을 수정하지 못했어요. 다시 시도해 주세요.');
    }
  };

  return <div className="h-full overflow-y-auto pb-24">
    <div className="mx-2">
      <InputItem inputId="schedule-name" value={name} onChange={(e:React.ChangeEvent<HTMLInputElement>)=>setName(e.target.value)} inputType="INPUT">
        일정명
      </InputItem>
      <ScheduleOptions options={options} edit>
        <DateItem value={start} handleDateChange={(day:Date)=>setStart(moment(day).format('YYYY-MM-DD'))}>
          {cycle === 'NONREPEAT' ? '날짜' : '반복 시작일'}
        </DateItem>
      </ScheduleOptions>
      <InputItem inputType="REPEAT" nowRepeat={cycle} handleChooseNo={()=>setCycle('NONREPEAT')}
        handleChooseMonthly={()=>setCycle('MONTHLY')} handleChooseAnnual={()=>setCycle('YEARLY')}>
        반복
      </InputItem>
      <PlannedPlaceInputs places={places} onChange={setPlaces}
        visitDate={repeating ? visitDate : cycle !== 'NONREPEAT' ? start : undefined}/>
      {conflict && <div role="alert" className="p-2 text-sm">
        <p>반복 설정을 바꾸면 {visitDate} 일정이 사라질 수 있어요. 이 날짜의 장소를 먼저 저장해 주세요.</p>
        <button className="min-h-11 text-navy-700" onClick={()=>{
          setStart(original.scheduleDate);
          setCycle(original.repeatCycle);
        }}>시작일과 반복 설정 되돌리기</button>
      </div>}
      {error && <p role="alert" className="p-2 text-sm text-red-600">{error}</p>}
    </div>
    <BottomButton onClick={save} label="저장하기" disabled={saving || conflict || !!options.error || !name.trim()}/>
  </div>;
}
