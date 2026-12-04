'use client';
import {useSearchParams} from 'next/navigation';
import ScheduleCreateForm from '@components/ScheduleCreateForm';

export default function DDayCreate() {
  const date = useSearchParams().get('date') ?? undefined;
  return <ScheduleCreateForm date={date}/>;
}
