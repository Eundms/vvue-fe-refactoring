'use client';

import React, { useEffect, useState } from 'react';
import FontSelector from '@components/atoms/fontSelector/FontSelector';
// pnpm add react-calendar
import Calendar from 'react-calendar';
// pnpm add moment
import moment from 'moment';
// css 적용
// import 'react-calendar/dist/Calendar.css';
import '@components/molecules/calendar/MainCalendar.css';
import { scheduleColors, getMonthScheduleApi, type ScheduleMarker } from 'apis/schedulesApi';


export type bottomType = 'YES' | 'NO';

interface IMainCalendarProps {
  dayClass?: (date:Date) => string;
  onDayTap?: (date:Date) => void;
  dateTags?: React.ReactNode;
  dateAction?: React.ReactNode;
  isProfile?: boolean;
  maxDate?: Date;
  bottomType: bottomType;
  value: any;
  handleDateChange: any;
}

export default function MainCalendar({
  bottomType,
  value,
  handleDateChange,
  isProfile,
  maxDate, dayClass, dateAction, dateTags, onDayTap,
}: IMainCalendarProps) {
  const selectedDate = moment(value).format('YYYY년 MM월 DD일');

  // 특정 달에 일정이 있는 날을 조회하기 위해
  // 달력을 이동할 때마다 년과 월을 구함
  const monthOfActiveMonth = moment(value).format('MM');
  const monthOfActiveYear = moment(value).format('YYYY');
  const [activeMonth, setActiveMonth] = useState(monthOfActiveMonth);
  const [activeYear, setActiveYear] = useState(monthOfActiveYear);

  const getActiveMonthYear = (activeStartDate: moment.MomentInput) => {
    const newActiveMonth = moment(activeStartDate).format('MM');
    setActiveMonth(newActiveMonth);
    const newActiveYear = moment(activeStartDate).format('YYYY');
    setActiveYear(newActiveYear);
  };

  const [monthList, setMonthList] = useState<Record<string, ScheduleMarker[]>>({});
  useEffect(() => {
    const month = Number(activeMonth);
    const year = Number(activeYear);

    let active = true;
    if (!isProfile && bottomType === 'NO') {
      getMonthScheduleApi(month, year).then(result => {
        if (active) setMonthList(result);
      }).catch(() => { if (active) setMonthList({}); });
    }
    return () => { active = false; };
  }, [activeMonth, activeYear, isProfile, bottomType]);

  return (
    <div>
      <Calendar
        maxDate={maxDate}
        onClickDay={onDayTap}
        tileClassName={({date,view}) => view==='month' && dayClass ? dayClass(date) : null}
        onActiveStartDateChange={({ activeStartDate }) => getActiveMonthYear(activeStartDate)}
        locale='ko'
        calendarType='gregory'
        className={'mx-auto w-full text-sm'+(dayClass?' personal-dates':'')}
        onChange={handleDateChange}
        value={value}
        // 다음 연도 화살표
        next2Label={null}
        // 이전 연도 화살표
        prev2Label={null}
        // 바로 근접해있는 이전 또는 다음 달의 날짜 보이지 않기
        showNeighboringMonth={false}
        formatDay={(locale: any, date: any) => moment(date).format('DD')}
        tileContent={({date}) => (
          <div className="flex justify-center items-center gap-0.5 absoluteDiv">
            {monthList[moment(date).format('YYYY-MM-DD')]?.map(kind =>
              <span key={kind} className="h-1.5 w-1.5 rounded-full" style={{backgroundColor:scheduleColors[kind]}}/>
            ) ?? <div className="no-plan-dot"/>}
          </div>
        )}
      />
      {bottomType === 'NO' ? (
        <div className={`relative text-[#424242] ps-[16px] py-[16px] border-b border-b-[#9E9E9E] ${dateTags ? 'flex flex-wrap items-center justify-between gap-1 bg-white' : ''} ${dateAction ? 'pe-14' : 'pe-3'}`}>
          <FontSelector variant="label">{selectedDate}</FontSelector>
          {dateTags}
          {dateAction}
        </div>
      ) : null}
    </div>
  );
}
