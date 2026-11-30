'use client';

import useSWR from 'swr';
import api from 'apis';
import {useState} from 'react';

export interface Preferences {
  activityMask: number;
  reminderDays: number[];
  quietStart: string|null;
  quietEnd: string|null;
}

export function useNotificationSettings() {
  const {data, error, mutate} = useSWR<Preferences>('notification-settings', async () => {
    const response = await api.get('/notify/settings');
    if (response.status !== 200) throw Error();
    return response.data;
  });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function save(section: string, value: unknown) {
    setBusy(true);
    setFailed(false);
    try {
      const response = await api.put('/notify/settings/' + section, JSON.stringify(value), {headers:{'Content-Type':'application/json'}});
      if (response.status !== 204) throw Error();
      await mutate();
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }
  return {data, busy, save, message:failed ? '저장하지 못했어요. 다시 시도해 주세요.' : error ? '설정을 불러오지 못했어요.' : ''};
}

export const card = 'mx-2 mt-2 rounded-lg bg-white px-4 py-3 text-sm';
export default function ReminderSettings() {
  const {data, busy, save, message} = useNotificationSettings();
  return <fieldset className={card} disabled={!data || busy}>
    <legend className="sr-only">일정 미리 알림</legend>
    <p className="font-semibold">일정 미리 알림</p>
    <div className="mt-2 flex gap-4">{[7,1,0].map(day => <label key={day} className="flex items-center gap-1 py-2">
      <input type="checkbox" checked={data?.reminderDays.includes(day) ?? false} onChange={e => {
        const days = data!.reminderDays.filter(d => d !== day);
        void save('reminders', e.target.checked ? [...days,day] : days);
      }}/>{day === 0 ? '당일' : day + '일 전'}
    </label>)}</div>
    {message && <p role="status">{message}</p>}
  </fieldset>;
}
