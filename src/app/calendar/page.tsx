'use client';

import { ActionButton, ActionLink } from '@components/atoms/button/ActionButton';
import React, { useEffect, useMemo } from 'react';
import useSWR from 'swr';
import {useRouter, useSearchParams} from 'next/navigation';

import {calendarCell, calendarDay} from 'utils/calendarDay';
import { PersonalDates, SharedDates } from '@components/molecules/calendar/PersonalDates';
import personalStyles from "@components/molecules/calendar/personal.module.css";
import { labels, sharedLabels, dayStyle, usePersonalCalendar } from '@components/molecules/calendar/personal';
import MainCalendar from '@components/molecules/calendar/MainCalendar';
import { ScheduleItem } from '@components/atoms/item/ScheduleItem';
import { PlanTitleText } from '@components/atoms/text/PlanTitleText';

import Link from 'next/link';
import AddButton from '@components/atoms/iconButtons/AddButton';
import { getCalendarDayData } from 'apis/schedulesApi';
import styles from './calendar.module.css';
import { useSetAtom } from 'jotai';
import { ScheduleAtom } from 'stores/schedule';
import ScheduleListSkeleton from '@components/molecules/scheduleList/ScheduleListSkeleton';

export default function Calendar() {
  // useState를 사용하기 위해선 'use client' 작성해야 함

  
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedDate = searchParams.get('date');
  const value = useMemo(() => calendarCell(requestedDate), [requestedDate]);

  const selectedDate = calendarDay(value);
  const {view, mode, options, layer, saved, display} = usePersonalCalendar();
  const [tappedDate, setTappedDate] = React.useState<string>();
  useEffect(() => {
    if (!layer) setTappedDate(undefined);
  }, [mode, layer]);
  const tags = tappedDate === selectedDate && view && layer ? sharedLabels(layer,selectedDate,view.today) : [];
  const dayClass = useMemo(() => layer && view ? dayStyle(layer, view.today) : undefined, [layer, view]);
  const setScheduleMemory = useSetAtom(ScheduleAtom);
  useEffect(() => { setScheduleMemory(selectedDate); }, [selectedDate, setScheduleMemory]);
  const {data: day, error, mutate} = useSWR(['daily-schedules', selectedDate],
    () => getCalendarDayData(selectedDate));
  const nowScheduleList = day?.schedules;
  const archived = day?.archivedVisits ?? [];

  const handleDateChange = (date: Date) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('date', calendarDay(date));
    // Keep the selection on this history entry so returning from a detail restores it.
    router.replace('/calendar?' + params.toString(), {scroll: false});
  };

  const goToCreate = () => {
    console.log('Create new plan');
  };

  return (
    <>
      <main className={styles.viewport}>
        <MainCalendar
          dayClass={dayClass}
          onDayTap={date => setTappedDate(calendarDay(date))}
          dateTags={tags.length > 0 && <div className={personalStyles.tags}>
            {tags.map(key => <span className={personalStyles[key]} key={key}>{labels[key]}</span>)}
          </div>}
          dateAction={view?.mine && view.personal ? <PersonalDates
            key={[view.viewer,view.link,view.mine.revision].join("-")} view={view} mine={view.mine} personal={view.personal}
            selected={selectedDate} mode={mode} layer={layer} options={options} saved={saved} />
            : view?.partner && view.link ? <SharedDates
              key={[view.viewer, view.link].join("-")} view={view} partner={view.partner}
              selected={selectedDate} mode={mode} layer={layer} display={display} /> : null}
          bottomType='NO'
          value={value}
          handleDateChange={handleDateChange}
        ></MainCalendar>
        {error ? <ActionButton variant="quiet" className="mx-4 my-5" onClick={() => void mutate()}>일정을 다시 불러오기</ActionButton>
        : !nowScheduleList ? <ScheduleListSkeleton label="선택한 날짜의 일정을 불러오는 중" />
        : nowScheduleList.length === 0 ? (
          <section aria-label="선택한 날짜의 일정" className="mx-4 mt-4 rounded-2xl bg-white px-5 py-6 text-center">
            <p className="text-sm font-medium text-navy-900">아직 함께 잡은 일정이 없어요</p>
            <ActionLink variant="secondary" className="mt-3"
              href={{pathname:'/d-day/create', query:{date:selectedDate}}}>일정 추가</ActionLink>
          </section>)
        : <div className={styles.scheduleList}>
          {nowScheduleList.map(visit => {
            const schedule = visit.scheduleResDto;
            return <ScheduleItem key={schedule.id} calendarType="CALENDAR"
              itemType={schedule.dateType === 'NORMAL' ? 'NORMAL' : 'NOTNORMAL'}
              calendarPlan={visit} scheduleId={schedule.id} scheduleName={schedule.scheduleName}
              scheduleDate={schedule.curDate}>
              <PlanTitleText>{schedule.scheduleName}</PlanTitleText>
            </ScheduleItem>;
          })}
        </div>}
        {archived.length > 0 && <section aria-label="삭제된 일정의 추억" className="mx-4 my-4 rounded-2xl bg-white p-4">
          <h2 className="vvue-type-label text-navy-900">삭제된 일정의 추억</h2>
          {archived.map(visit => <Link key={visit.memoryId} href={`/memory/${visit.memoryId}`}
            className="flex min-h-11 items-center justify-between gap-2 text-navy-900">
            {visit.scheduleName}<span aria-hidden="true">→</span>
          </Link>)}
        </section>}
      </main>
      {nowScheduleList && nowScheduleList.length > 0 && <div className='absolute bottom-20 right-2'>
        <Link href={{
          pathname: '/d-day/create',
          query: { date: selectedDate },
        }}>
          <AddButton onClick={goToCreate} size={45} />
        </Link>
      </div>}
    </>
  );
}
