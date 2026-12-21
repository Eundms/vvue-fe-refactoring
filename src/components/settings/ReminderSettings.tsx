'use client';

import SettingSwitch from './SettingSwitch';
import useSWR from 'swr';
import api from 'apis';
import {useState} from 'react';

export interface Preferences {
  letterPushEnabled: boolean;
  tastePushEnabled: boolean;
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
      return true;
    } catch { setFailed(true); return false; }
    finally { setBusy(false); }
  }
  return {data, busy, save, message:failed ? '저장하지 못했어요. 다시 시도해 주세요.' : error ? '설정을 불러오지 못했어요.' : ''};
}

export const card = 'mt-2 rounded-lg bg-white px-4 py-3 text-sm';
export default function ReminderSettings() {
  const {data, busy, save, message} = useNotificationSettings();
  return <section className={card}>
    <h3 className="font-semibold">일정 미리 알림</h3>
    {[7,1,0].map(day => <SettingSwitch key={day} label={day ? day + '일 전' : '당일'}
      disabled={!data || busy} checked={data?.reminderDays.includes(day) ?? false}
      onChange={checked => {
        if (!data) return;
        const days = data.reminderDays.filter(d => d !== day);
        void save('reminders', checked ? [...days, day] : days);
      }} />)}
    {message && <p role="status">{message}</p>}
  </section>;
}
