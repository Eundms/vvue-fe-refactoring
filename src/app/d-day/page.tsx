'use client';

import React  from 'react';
import DDayScheduleList from '@components/molecules/scheduleList/DDayScheduleList';
import AddButton from '@components/atoms/iconButtons/AddButton';
import Link from 'next/link';

import { usePaired } from 'context/CoupleGate';

const DDay = () => {
  if (!usePaired()) return <p className="h-full bg-white p-6 text-center text-gray-700">등록된 디데이가 없어요.</p>;
  const goToCreate = () => {
    console.log('Create new plan');
  };

  return (
    <section aria-label="디데이 목록" className="h-full bg-white">
      <DDayScheduleList />
      <div className='absolute bottom-20 right-2'>
        <Link href='/d-day/create'>
          <AddButton onClick={goToCreate} size={45} />
        </Link>
      </div>
    </section>
  );
};

export default DDay;
