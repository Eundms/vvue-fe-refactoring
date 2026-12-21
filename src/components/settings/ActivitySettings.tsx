'use client';
import SettingSwitch from './SettingSwitch';
import {card, useNotificationSettings} from './ReminderSettings';

const categories = [
  {key:'schedule', bit:1, label:'일정 변경'},
  {key:'places', bit:2, label:'방문 장소 변경'},
  {key:'memory', bit:4, label:'새 추억 등록'},
];

export default function ActivitySettings() {
  const {data, busy, save, message} = useNotificationSettings();
  return <section className={card}>
    <h3 className="font-semibold">상대방 활동 알림</h3>
    {categories.map(({key,bit,label}) => <SettingSwitch key={key} label={label}
      disabled={!data || busy} checked={!!((data?.activityMask ?? 0) & bit)}
      onChange={checked => void save('activity/' + key, checked)} />)}
    <SettingSwitch label="편지 도착 푸시" disabled={!data || busy} checked={data?.letterPushEnabled ?? true}
      onChange={checked => void save('letter',checked)} />
    <SettingSwitch label="둘만의 질문 푸시" disabled={!data || busy} checked={data?.tastePushEnabled ?? true}
      onChange={checked => void save('taste', checked)} />
    {message && <p role="status">{message}</p>}
  </section>;
}
