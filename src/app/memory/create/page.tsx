'use client';
import moment from 'moment';
import useSWR from 'swr';
import {useSearchParams} from 'next/navigation';
import {getCalendarDayData, getEachScheduleApi, stopsFor} from 'apis/schedulesApi';
import MemoryEditor from '@components/memory/MemoryEditor';

export default function CreateMemoryPage() {
  const searchParams = useSearchParams();
  const scheduleId = Number(searchParams.get('scheduleId'));
  const scheduleDate = searchParams.get('scheduleDate') ?? moment().format('YYYY-MM-DD');

  const {data: schedule, isLoading} = useSWR(scheduleId > 0 ? ['memory-plan',scheduleId,scheduleDate] : null, () => getEachScheduleApi(scheduleId,scheduleDate));
  const {data:day} = useSWR(['daily-schedules',scheduleDate],()=>getCalendarDayData(scheduleDate));
  const visit = day?.schedules.find(v=>v.scheduleResDto.id===scheduleId);
  if (isLoading) return <p className="p-4">일정을 불러오고 있어요.</p>;
  if (!schedule?.id) return <p className="p-4">일정을 확인해 주세요.</p>;
  return <MemoryEditor firstWriter={!!visit && !visit.memoryId} key={scheduleId + ':' + scheduleDate} scheduleId={scheduleId} scheduleName={schedule.scheduleName} scheduleDate={scheduleDate} places={stopsFor(schedule)} />;
}
