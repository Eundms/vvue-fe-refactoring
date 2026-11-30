'use client';
import {card, useNotificationSettings} from './ReminderSettings';

const categories = [
  {key:'schedule', bit:1, label:'일정 변경'},
  {key:'places', bit:2, label:'방문 장소 변경'},
  {key:'memory', bit:4, label:'새 추억 등록'},
];

export default function ActivitySettings() {
  const {data, busy, save, message} = useNotificationSettings();
  return <fieldset className={card} disabled={!data || busy}>
    <legend className="sr-only">상대방 활동 알림</legend>
    <p className="mb-2 font-semibold">상대방 활동 알림</p>
    {categories.map(({key,bit,label})=><label key={key} className="flex items-center justify-between py-2">
      {label}<input type="checkbox" checked={!!((data?.activityMask ?? 0) & bit)}
        onChange={e=>void save('activity/' + key,e.target.checked)}/>
    </label>)}
    {message && <p role="status">{message}</p>}
  </fieldset>;
}
