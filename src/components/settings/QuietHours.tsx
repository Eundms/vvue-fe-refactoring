'use client';
import { ActionButton } from '@components/atoms/button/ActionButton';
import {useState} from 'react';
import {card, useNotificationSettings} from './ReminderSettings';
import SettingSwitch from './SettingSwitch';

export default function QuietHours() {
  const {data, busy, save, message} = useNotificationSettings();
  const [editing,setEditing] = useState(false);
  const [from,setFrom] = useState('');
  const [until,setUntil] = useState('');
  const start = data?.quietStart;
  const end = data?.quietEnd;
  return <section className={card}>
    <SettingSwitch label="조용한 시간" checked={!!start} disabled={busy || !data}
      onChange={async enabled => {
        if (await save('quiet',enabled ? {start:'23:00',end:'08:00'} : {start:null,end:null})) setEditing(false);
      }}/>
    <p className="text-xs text-gray-600">이 시간에는 푸시를 쉬고 알림함에만 남겨요. (한국 시간)</p>
    {start && end && (editing ? <fieldset disabled={busy} className="mt-3 flex flex-wrap items-center gap-3">
      <label>시작 <input type="time" value={from} onChange={e=>setFrom(e.target.value)}/></label>
      <label>종료 <input type="time" value={until} onChange={e=>setUntil(e.target.value)}/></label>
      <ActionButton variant="quiet" type="button" onClick={()=>setEditing(false)}>취소</ActionButton>
      <ActionButton type="button" disabled={!from || !until || from===until}
        onClick={async()=>{if(await save('quiet',{start:from,end:until})) setEditing(false);}}>저장하기</ActionButton>
    </fieldset> : <div className="mt-2 flex items-center justify-between">
      <span>{start} – {end}</span><ActionButton variant="quiet" type="button" disabled={busy}
        onClick={()=>{setFrom(start);setUntil(end);setEditing(true);}}>시간 수정</ActionButton>
    </div>)}
    {message && <p role="status">{message}</p>}
  </section>;
}
