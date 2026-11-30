'use client';

import {useState} from 'react';
import {card, useNotificationSettings} from './ReminderSettings';

export default function QuietHours() {
  const {data, busy, save, message} = useNotificationSettings();
  return <section className={card}>
    <h3 className="font-semibold">조용한 시간</h3>
    <p className="mt-1 text-xs text-gray-600">한국 시간 기준으로 이 시간에는 푸시를 쉬고 알림함에만 남겨요.</p>
    {data && <QuietForm key={data.quietStart + '/' + data.quietEnd} start={data.quietStart} end={data.quietEnd}
      busy={busy} save={(start,end) => save('quiet',{start,end})}/>}
    {message && <p role="status">{message}</p>}
  </section>;
}

function QuietForm({start,end,busy,save}:{start:string|null;end:string|null;busy:boolean;save:(a:string|null,b:string|null)=>void}) {
  const [from,setFrom] = useState(start || '23:00');
  const [until,setUntil] = useState(end || '08:00');
  const [enabled,setEnabled] = useState(!!start);
  const changed = enabled !== !!start || (enabled && (from !== start || until !== end));
  return <fieldset disabled={busy} className="mt-3">
    <label><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/> 조용한 시간 사용</label>
    {enabled && <div className="my-3 flex flex-wrap gap-3">
      <label>시작 <input type="time" value={from} onChange={e=>setFrom(e.target.value)}/></label>
      <label>종료 <input type="time" value={until} onChange={e=>setUntil(e.target.value)}/></label>
    </div>}
    {changed && <button className="ml-2 rounded-lg bg-navy-50 px-3 py-2 text-navy-800" disabled={enabled && (!from || !until || from===until)}
      onClick={()=>save(enabled?from:null,enabled?until:null)}>저장</button>}
  </fieldset>;
}
