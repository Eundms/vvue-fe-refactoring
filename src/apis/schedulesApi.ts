import axios, { query } from 'apis';
import { queryFilter } from 'utils/queryFilter';

const apiUrl = '/schedules';

// 일정의 정보들
export interface PlannedStop { name: string; address?: string | null; memo?: string | null; kakaoPlaceId?: string | null; lat?: number | null; lng?: number | null }

export function stopsFor(schedule: ScheduleProps): PlannedStop[] {
  return schedule.plannedStops ?? (schedule.plannedPlaces ?? []).map(name => ({name}));
}

export const scheduleColors = ['#236fff', '#36B7E6', '#FA7BA4'];
const scheduleLineColors = { special: '#006BFF', shared: '#FFB300' };

export function scheduleLineColor(schedule: Pick<ScheduleProps, 'dateType' | 'ownerSlot'>) {
  if (schedule.dateType !== 'NORMAL') return scheduleLineColors.special;
  // ownerSlot identifies the same partner for both viewers.
  const slot = schedule.ownerSlot;
  return slot === 1 || slot === 2 ? scheduleColors[slot] : scheduleLineColors.shared;
}

export interface ScheduleProps {
  personalOwnerId?: number | null;
  ownerNickname?: string;
  ownerSlot?: number;
  startTime?: string | null;
  endTime?: string | null;
  occurrenceId?: number | null;
  plannedStops?: PlannedStop[];
  plannedPlaces?: string[];
  curDate: string;
  dateType: string;
  id: number;
  marriedId: number;
  repeatCycle: string;
  scheduleDate: string;
  scheduleName: string;
}

export interface GetDdayScheduleProps {
  hasNext: boolean;
  lastId: number;
  scheduleResDtoList: ScheduleProps[];
}

export interface ScheduleTotalProps {
  memoryId: number;
  wroteMemory: boolean;
  scheduleResDto: ScheduleProps;
}
// 일정 등록 또는 수정
export interface NewScheduleProps {
  personal?: boolean;
  allDay?: boolean;
  startTime?: string | null;
  endTime?: string | null;
  plannedStops?: PlannedStop[];
  plannedPlaces?: string[];
  repeatCycle: string | undefined;
  scheduleDate: string | undefined;
  scheduleName: string | undefined;
}

// 일정 등록
export const createScheduleApi = async (props: NewScheduleProps) => {
  const res = await axios.post<ScheduleProps[]>(apiUrl, props);
  console.log('일정 등록!!', res.data);
  return res;
};

// 특정 일정의 정보 조회
export const getEachScheduleApi = async (scheduleId: number, date?: string | null) => {
  const path = date ? `${apiUrl}/${scheduleId}/visits/${encodeURIComponent(date)}` : `${apiUrl}/${scheduleId}`;
  const res = await axios.get<ScheduleProps>(path);
  console.log('각 일정 확인!!', res.data);
  return res.data;
};

export const updateVisitPlaces = (id: number, date: string, plannedStops: PlannedStop[]) =>
  axios.put(`${apiUrl}/${id}/visits/${encodeURIComponent(date)}`, {plannedStops});

// 특정 일정 수정
export const updateScheduleApi = async (scheduleId: number, props: NewScheduleProps) => {
  const res = await axios.put<{scheduleId: number}>(`${apiUrl}/${scheduleId}`, props);
  return res;
};

// 특정 일정 삭제
export const deleteScheduleApi = async (scheduleId: number) => {
  const res = await axios.delete(`${apiUrl}/${scheduleId}`);
  if (!(res.status >= 200 && res.status < 300)) throw new Error('일정 삭제 실패');
  return res.data;
};

// 특정 달의 일정 조회
export const getMonthScheduleApi = async (month: number, year: number) => {
  const res = await axios.get<{ scheduledDates: string[]; ownerSlots?: Record<string,number[]> }>(`${apiUrl}/calendar`, {
    params: {
      month: month,
      year: year,
    },
  });
  return res.data.ownerSlots ?? Object.fromEntries(res.data.scheduledDates.map(date=>[date,[0]]));
};

// 특정 날짜의 일정 조회
type CalendarDayData = { schedules: ScheduleTotalProps[]; archivedVisits?: {memoryId:number; scheduleName:string}[] };

export const getCalendarDayData = async (date: string) => {
  const res = await axios.get<CalendarDayData>(`${apiUrl}/calendar-daily`, {
    params: {
      date: date,
    },
  });
  if (!Array.isArray(res.data.schedules)) throw new Error("일정 조회 실패");
  return res.data;
};

export const getCalendarDailyApi = async (date: string) => (await getCalendarDayData(date)).schedules;

// D-DAY(예정된 일정) 목록 조회
export const getAllScheduleApi = async (idCursor: any, size: number) => {
  const res = await axios.get<GetDdayScheduleProps>(`${apiUrl}/dday`, {
    params: {
      idCursor: idCursor,
      size: size,
    },
  });
  console.log('D-Day 일정 출력!!', res.data);
  return res;
};

// 부부 가입 시, 결혼 기념일 또는 생일을 일정으로 등록
export const createAnniversaryApi = async (props: NewScheduleProps) => {
  const res = await axios.post<ScheduleProps[]>(`${apiUrl}/marry`, props);
  console.log('결혼기념일/부부생일 등록!!', res.data);
  return res.data;
};
