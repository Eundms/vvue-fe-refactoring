'use client';
import {useSearchParams} from 'next/navigation';
import ScheduleCreateForm from '@components/ScheduleCreateForm';

export default function DDayCreate() {
  const params = useSearchParams();
  const date = params.get('date') ?? undefined;
  return <ScheduleCreateForm date={date} name={params.get('name') ?? ''}/>;
}
