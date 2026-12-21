import {useState, type ReactNode} from 'react';
import {ChoiceButton} from './atoms/button/ChoiceButton';
import FontSelector from './atoms/fontSelector/FontSelector';
import type {ScheduleProps} from 'apis/schedulesApi';

export function useScheduleOptions() {
  const [personal, setPersonal] = useState(false);
  const load = (item: ScheduleProps) => setPersonal(item.personalOwnerId != null);
  return {load, fields: {personal}, setPersonal};
}

export default function ScheduleOptions({options, edit, children}: {
  options: ReturnType<typeof useScheduleOptions>;
  edit?: boolean;
  children: ReactNode;
}) {
  const {personal} = options.fields;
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
  </>;
}
