import React from 'react';
import PhotoCaption from './PhotoCaption';
import HeartIcon from 'assets/HeartIcon.png';
import FontSelector from '@components/atoms/fontSelector/FontSelector';
import { useAtomValue } from 'jotai';
import { marriedDateAtom, myInfoAtom, spouseInfoAtom } from 'stores/marriedUserStore';
import Link from 'next/link';
import {milestones} from 'app/milestones/dates';
import {useSeoulDate} from 'app/anniversary/anniversary';
import { scheduleCountdown, weddingCaption } from 'utils/calculateDays';
import { cls } from 'utils/cls';
import Image from 'next/image';

const MainUserInfoWrapper = ({photo}: {photo?: HTMLImageElement}) => {
  const marriedInfo = useAtomValue(marriedDateAtom);
  const myInfo = useAtomValue(myInfoAtom);
  const spouseInfo = useAtomValue(spouseInfoAtom);

  const today = useSeoulDate();
  const next = marriedInfo && today ? milestones(marriedInfo, today).find(item => item.date >= today) : undefined;

  return (
    <>
      <div
        className={cls(
          'text-center w-full top-20 z-30 absolute left-1/2 transform -translate-x-1/2'
        )}
      >
        <PhotoCaption photo={photo} className="mx-auto w-fit max-w-[calc(100%-2rem)] rounded-2xl px-4 py-2">
          <FontSelector variant="caption">{marriedInfo}</FontSelector>
          <div className={cls('text-2xl mt-1')}>
            <div className="grid grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)] items-center gap-2">
              <div className="min-w-0 break-words text-right">
                <FontSelector variant="section">{myInfo.nickname}</FontSelector>
              </div>
              <Image src={HeartIcon} alt="" width={40} height={40} unoptimized className="h-10 w-10" />
              <div className="min-w-0 break-words text-left">
                <FontSelector variant="section">{spouseInfo.nickname}</FontSelector>
              </div>
            </div>
          </div>
        </PhotoCaption>
      </div>
      <div className='absolute top-1/3 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center'>
        {marriedInfo && <Link href="/milestones" aria-label="우리 기념일 보기" className="block whitespace-nowrap rounded-2xl bg-white/90 px-4 py-2 text-navy-900">
          <FontSelector variant="section">{weddingCaption(marriedInfo)}</FontSelector>
          {next && <span className="block text-sm">{next.date === today ? '오늘은' : '다음은'} {next.name} · {scheduleCountdown(next.date)} ›</span>}
        </Link>}
      </div>
    </>
  );
};

export default MainUserInfoWrapper;
