'use client';

import { RedirectButton } from '@components/atoms/iconButtons/RedirectButton';
import { ActionButton, ActionLink } from '@components/atoms/button/ActionButton';
import Link from 'next/link';
import {useState} from 'react';
import useSWR from 'swr';
import {IoChevronDown, IoChevronUp} from 'react-icons/io5';
import {getMarriedInfoApi} from 'apis/marriedApi';
import {getCalendarDailyApi} from 'apis/schedulesApi';
import {usePaired} from 'context/CoupleGate';
import {scheduleCountdown, weddingCaption} from 'utils/calculateDays';
import {useSeoulDate} from 'app/anniversary/anniversary';
import {Milestone, milestones} from './dates';

function Plans({item, coupleId}: {item: Milestone; coupleId:number}) {
  const {data, error, mutate} = useSWR(['milestone-plans', coupleId, item.date], async () => {
    const schedules = await getCalendarDailyApi(item.date);
    if (!Array.isArray(schedules)) throw new Error();
    return schedules;
  });
  if (error) return <ActionButton variant="quiet" onClick={() => mutate()}>일정을 다시 불러오기</ActionButton>;
  if (!data) return <p role="status" className="py-2 text-sm">이날의 일정을 확인하고 있어요.</p>;
  return <div className="mb-3 grid gap-2 rounded-xl bg-gray-50 p-3">
    {data.map(({scheduleResDto:s, memoryId}) => <Link key={s.id}
      href={memoryId > 0 ? '/memory/' + memoryId : '/d-day/' + s.id + '?date=' + item.date}
      className="flex min-h-[44px] items-center justify-between gap-2 text-sm">
      <strong>{s.scheduleName}</strong><span className="shrink-0">{memoryId > 0 ? '추억 보기' : '일정 보기'} ›</span>
    </Link>)}
    <ActionLink variant="quiet" href={'/d-day/create?' + new URLSearchParams({date:item.date, name:item.name})}>{data.length ? '이날 다른 계획 추가' : '이날 계획하기'} ›</ActionLink>
  </div>;
}

export default function MilestonesPage() {
  const paired = usePaired();
  const today = useSeoulDate();
  const {data, error, mutate} = useSWR(paired ? 'marriedInfo' : null, getMarriedInfoApi);
  const [showPast, setShowPast] = useState(false);
  const [selected, setSelected] = useState('');
  const wedding = data?.data?.marriedDay;
  const list = wedding && today ? milestones(wedding, today) : [];
  const upcoming = list.filter(item => item.date >= today!);
  const past = list.filter(item => item.date < today!).reverse();
  function row(item: Milestone) {
    const key = item.date + item.name;
    const active = key === selected;
    const nearest = item === upcoming[0];
    return <li key={key} className="border-b border-gray-100">
      <button aria-expanded={active} onClick={() => setSelected(active ? '' : key)}
        className="flex w-full items-center gap-3 py-4 text-left">
        <span className="flex-1"><strong>{item.name}</strong><time dateTime={item.date} className="mt-1 block text-sm text-gray-600">{item.date.replaceAll('-', '. ')}</time></span>
        {nearest && <span className="rounded-full bg-navy-50 px-2.5 py-1 text-sm font-semibold text-navy-700">{scheduleCountdown(item.date)}</span>}
        {active ? <IoChevronUp/> : <IoChevronDown/>}
      </button>
      {active && <Plans key={key} item={item} coupleId={data!.data.id}/>}
    </li>;
  }
  return <main className="vvue-scroll h-full overflow-y-auto bg-white px-5 pb-8">
    <header className="flex h-[54px] items-center gap-3"><RedirectButton href="/main" label="홈으로" className="-ml-2" /><h1 className="font-semibold">우리 기념일</h1></header>
    {!paired ? <ActionLink href="/user/marry/code">상대방과 연결하기</ActionLink>
      : error || (data && data.status !== 200) ? <ActionButton variant="quiet" onClick={() => mutate()}>부부 정보를 다시 불러오기</ActionButton>
      : !data || !today ? <p role="status">기념일을 불러오고 있어요.</p>
      : !list.length ? <ActionLink variant="quiet" href="/user/marry/info">결혼한 날 설정하기 ›</ActionLink>
      : <><div className="my-5"><p className="text-sm text-gray-600">결혼한 날 · {wedding}</p>
        <h2 className="mt-1 text-2xl font-bold">{weddingCaption(wedding!)}</h2></div>
        <h3 className="pt-4 text-sm font-semibold text-gray-600">다가오는 기념일</h3>
        <ul>{upcoming.map(row)}</ul>
        {!!past.length && <><button aria-expanded={showPast} className="mt-4 py-3 text-sm font-semibold" onClick={() => setShowPast(!showPast)}>지난 기념일 {showPast ? '접기' : '보기'}</button>
          {showPast && <ul>{past.map(row)}</ul>}</>}
      </>}
  </main>;
}
