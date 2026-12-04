import Link from 'next/link';
import {IoCalendarOutline} from 'react-icons/io5';

export default function ScheduleUnavailable({date, retry}: {date: string | null; retry: () => void}) {
  const calendar = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? '/calendar?date=' + date : '/calendar';
  return <main className="h-full overflow-y-auto bg-white px-6" style={{fontFamily:'Pretendard, sans-serif'}}>
    <section aria-labelledby="schedule-unavailable" className="mx-auto flex min-h-full max-w-xs flex-col items-center justify-center py-8 text-center">
      <div aria-hidden="true" className="mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-navy-50 text-navy-600">
        <IoCalendarOutline size={32} />
      </div>
      <h1 id="schedule-unavailable" className="text-xl text-navy-900" style={{fontFamily:'Jua, sans-serif'}}>이 일정을 열 수 없어요</h1>
      <p className="mt-2 text-sm leading-6 text-gray-600">다시 시도하거나 달력에서 일정을 확인해 주세요.</p>
      <Link replace href={calendar} className="mt-6 flex min-h-[46px] w-full items-center justify-center rounded-xl bg-navy-600 px-4 text-sm font-semibold text-white">달력으로 돌아가기</Link>
      <button type="button" onClick={retry} className="mt-1 min-h-[44px] px-5 text-sm font-semibold text-navy-700">다시 시도</button>
    </section>
  </main>;
}
