'use client';

import React, { useEffect, useState } from 'react';
import {useDraftLabel} from '@components/memory/useDraftLabel';
import {memoryEntry} from 'utils/memoryEntry';
// D-day 계산하는 함수
import { scheduleCountdown } from 'utils/calculateDays';
import { IoRepeat } from 'react-icons/io5';
import ActionIconButton from '../button/ActionIconButton';
import { useLongPress } from 'use-long-press';
import FontSelector from '../fontSelector/FontSelector';
import { useRouter } from 'next/navigation';
import ScheduleDeleteDialog from '@components/organisms/modalWithButtons/ScheduleDeleteDialog';
import {ActionButton} from '@components/atoms/button/ActionButton';
import useSWR from 'swr';
import {getUserInfoApi} from 'apis/userApi';
import { scheduleColors, ScheduleProps, ScheduleTotalProps } from 'apis/schedulesApi';

// 고정 일정 또는 새로 계획한 일정
export type itemType = 'NORMAL' | 'NOTNORMAL';
// 달력 페이지 또는 디데이 페이지
export type calendarType = 'CALENDAR' | 'DDAY';

interface ScheduleItemProps {
  itemType: itemType;
  calendarType: calendarType;
  calendarFix?: ScheduleTotalProps;
  ddayFix?: ScheduleProps;
  calendarPlan?: ScheduleTotalProps;
  ddayPlan?: ScheduleProps;
  scheduleId: number | undefined;
  scheduleName: string;
  scheduleDate: string;
  children: React.ReactNode;
}

export const ScheduleItem = ({
  itemType,
  calendarType,
  calendarFix,
  calendarPlan,
  ddayFix,
  ddayPlan,
  scheduleId,
  scheduleName,
  scheduleDate,
  children,
}: ScheduleItemProps) => {
  const calendarSchedule = calendarPlan || calendarFix;
  const ddaySchedule = ddayFix || ddayPlan;
  const {data:viewer} = useSWR(ddaySchedule?.personalOwnerId ? 'myInfo' : null, getUserInfoApi);
  const canEdit = ddaySchedule?.personalOwnerId == null || viewer?.data.id === ddaySchedule.personalOwnerId;
  const memoryId = calendarSchedule?.memoryId;
  const entry = memoryEntry(calendarSchedule);
  const resume = useDraftLabel(calendarSchedule);

  // 일정을 꾹 눌렀을 때 수정/삭제 버튼이 뜨도록 만들기 위한 변수와 함수
  const [enabled, setEnabled] = React.useState(true);
  const [longPressed, setLongPressed] = React.useState(false);
  const [openButton, setOpenButton] = React.useState('No');
  const [openStatus, setOpenStatus] = useState(false);
  const [openDeleteStatus, setOpenDeleteStatus] = useState(false);

  const callback = React.useCallback(() => {
    setLongPressed(true);
  }, []);

  const bind = useLongPress(enabled && canEdit ? callback : null, {
    onFinish: (event: any, meta: any) => {
      setLongPressed(false);
      setOpenStatus(false);
      setTimeout(() => setOpenButton('Yes'), 400);
      console.log('Open Button', meta);
    },
  });

  // 원하는 위치에 수정/삭제 버튼이 뜨도록 하는 변수와 함수
  // const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  // const handleMouseMove = (event: any) => {
  //   setMousePosition({ x: event.clientX, y: event.clientY });
  // };
  // useEffect(() => {
  //   window.addEventListener('mousemove', handleMouseMove);
  //   return () => {
  //     window.removeEventListener('mousemove', handleMouseMove);
  //   };
  // }, []);
  // const leftPosition = mousePosition.x - 20;

  // 수정 버튼 눌렀을 때
  const router = useRouter();
  const selected = calendarSchedule?.scheduleResDto ?? ddaySchedule;
  const visitQuery = selected && selected.repeatCycle !== 'NONREPEAT' ? '?date=' + selected.curDate : '';
  const clickUpdate = () => {
    setOpenButton('No');
    router.push(`/d-day/${scheduleId}/edit${visitQuery}`);
    console.log('Update');
  };

  // 삭제 버튼 눌렀을 때
  const clickDelete = () => {
    console.log('Delete');
    setOpenButton('No');
    setOpenStatus(true);
  };

  // 닫기 버튼 눌렀을 때
  const clickClose = () => {
    setOpenButton('No');
    console.log('Close');
  };

  const deleteSchedule = async () => {
    await setOpenDeleteStatus(false);
    await console.log('Delete Schedule');
    await setOpenDeleteStatus(true);
  };

  const clickSchedule = () => {
    router.push(`/d-day/${scheduleId}${visitQuery}`);
    console.log('Update');
  };

  return (
    <>
      {calendarType === 'CALENDAR' ? (
        <div className="mx-4 flex items-center gap-2 border-b border-gray-100 py-3">
          <button type="button" onClick={clickSchedule} className="flex min-w-0 flex-1 items-center gap-3 text-left">
            <span className="w-12 shrink-0 text-sm font-bold">{selected?.startTime || '종일'}
              {selected?.endTime && <span className="block text-xs font-normal text-gray-500">~ {selected.endTime}</span>}
            </span>
            <div className="min-w-0 break-words">{children}
              <span className="mt-1 flex items-center gap-1 text-xs text-gray-600">
                <span className="h-2 w-2 rounded-full" style={{backgroundColor:scheduleColors[selected?.ownerSlot ?? 0]}}/>
                {selected?.ownerNickname || '함께'}
                {selected?.repeatCycle !== 'NONREPEAT' && <IoRepeat aria-label="반복"/>}
              </span>
            </div>
          </button>
          {memoryId && <ActionIconButton action="view" label="추억 보기" href={`/memory/${memoryId}`} />}
          {entry && <ActionIconButton {...entry} label={resume ? "이어서 쓰기" : entry.label} />}
        </div>
      ) : (
        <div
          className='p-[16px] border-b border-b-[#9E9E9E] flex justify-between static'
          {...bind()}
        >
          <div className='flex'>
            <div>
              {itemType !== 'NORMAL' ? (
                <div className='me-[16px] bg-[#006BFF] w-[3px] h-[28px] rounded-[8px] inline-block'></div>
              ) : (
                <div className='me-[16px] bg-[#FFB300] w-[3px] h-[28px] rounded-[8px] inline-block'></div>
              )}
            </div>
            <button type="button" className="inline-block text-left" onClick={() => { if (!longPressed && openButton !== 'Yes') clickSchedule(); }}>{children}</button>
          </div>
          <div className='inline-block ps-[4px]'>
            {/* 디데이 페이지 & (고정 일정 or 새로 작성한 일정) => 남은 날짜 */}
            <div className='text-2xl font-semibold w-[92px] text-end'>{scheduleCountdown(scheduleDate)}</div>
          </div>
          {openButton === 'Yes' ? (
            <div
              className='z-20 absolute bg-gray-50 border border-gray-500 rounded-[8px]'
              // style={{ left: `${leftPosition}px` }}
              style={{
                left: '50%',
                transform: 'translate(-50%, 0%)', // 가운데 정렬을 위한 transform 속성 추가
              }}
            >
              <FontSelector variant="body">
                <div>
                  <ActionButton variant="quiet" className="w-full" onClick={clickUpdate}>수정</ActionButton>
                </div>
                <div>
                  {itemType === 'NORMAL' ? (
                    <ActionButton variant="quiet" className="w-full" onClick={clickDelete}>삭제</ActionButton>
                  ) : null}
                </div>
                <div>
                  <ActionButton variant="quiet" className="w-full" onClick={clickClose}>닫기</ActionButton>
                </div>
              </FontSelector>
            </div>
          ) : null}
        </div>
      )}
      {(openStatus || openDeleteStatus) && scheduleId && <ScheduleDeleteDialog id={scheduleId}
        repeating={selected?.repeatCycle !== 'NONREPEAT'}
        onClose={() => { setOpenStatus(false); setOpenDeleteStatus(false); }}
        onDeleted={() => window.location.reload()} />}
    </>
  );
};
