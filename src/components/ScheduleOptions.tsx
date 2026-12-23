import {useCallback, useState, type ReactNode} from 'react';
import {ChoiceButton} from './atoms/button/ChoiceButton';
import FontSelector from './atoms/fontSelector/FontSelector';
import type {ScheduleProps} from 'apis/schedulesApi';

export function useScheduleOptions() {
  const [personal, setPersonal] = useState(false);
  const [allDay, setAllDay] = useState(true);
  const [startTime, setStart] = useState('');
  const [endTime, setEnd] = useState('');
  const load = useCallback((item: ScheduleProps) => {
    setPersonal(item.personalOwnerId != null);
    setAllDay(!item.startTime);
    setStart(item.startTime ?? '');
    setEnd(item.endTime ?? '');
  }, []);
  const error = allDay ? '' : !startTime ? '시작 시간을 입력해 주세요.'
    : endTime && endTime <= startTime ? '종료 시간은 시작 시간보다 늦어야 해요.' : '';
  const fields = {personal, allDay, startTime: allDay ? null : startTime, endTime: allDay ? null : endTime || null};
  return {load, fields, error, setPersonal, setAllDay, setStart, setEnd};
}

export default function ScheduleOptions({options, edit, children}: {
  options: ReturnType<typeof useScheduleOptions>;
  edit?: boolean;
  children: ReactNode;
}) {
  const {personal, allDay, startTime, endTime} = options.fields;
  return <>
    <section className="bg-white px-2 py-3 space-y-2">
      <FontSelector variant="label">일정 유형</FontSelector>
      <div className="flex gap-2">
        <ChoiceButton disabled={edit} selected={!personal} onClick={()=>options.setPersonal(false)}>공유 일정</ChoiceButton>
        <ChoiceButton disabled={edit} selected={personal} onClick={()=>options.setPersonal(true)}>개인 일정</ChoiceButton>
      </div>
      {personal && <p className="text-sm text-gray-600">상대방도 볼 수 있고, 나만 수정할 수 있어요.</p>}
    </section>
    {children}
    <section className="bg-white px-2 py-3 space-y-2">
      <FontSelector variant="label">시간</FontSelector>
      <div className="flex gap-2">
        <ChoiceButton selected={allDay} onClick={()=>options.setAllDay(true)}>종일</ChoiceButton>
        <ChoiceButton selected={!allDay} onClick={()=>options.setAllDay(false)}>시간 지정</ChoiceButton>
      </div>
      {!allDay && <div className="flex gap-2">
        <label className="min-w-0 flex-1 text-sm">시작
          <input className="mt-1 block w-full rounded-lg bg-[#E5F0FF] p-2" type="time" required
            value={startTime ?? ''} onChange={e=>options.setStart(e.target.value)}/>
        </label>
        <label className="min-w-0 flex-1 text-sm">종료 (선택)
          <input className="mt-1 block w-full rounded-lg bg-[#E5F0FF] p-2" type="time"
            value={endTime ?? ''} onChange={e=>options.setEnd(e.target.value)}/>
        </label>
      </div>}
      {options.error && <p role="status" className="text-sm text-red-600">{options.error}</p>}
    </section>
  </>;
}
