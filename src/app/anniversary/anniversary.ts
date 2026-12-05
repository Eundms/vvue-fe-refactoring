import moment from 'moment-timezone';
import useSWR from 'swr';
import {getCalendarDailyApi, PlannedStop} from 'apis/schedulesApi';
import {PlaceProps} from 'apis/memoryApi';

// Seven Seoul calendar days centred on the anniversary, including across New Year.
export function anniversaryDates(wedding: string, today: string) {
  const day = moment.utc(today, 'YYYY-MM-DD', true);
  if (!day.isValid() || !moment.utc(wedding, 'YYYY-MM-DD', true).isValid()) return;
  for (const year of [day.year()-1, day.year(), day.year()+1]) {
    const current = year + wedding.slice(4);
    const previous = (year-1) + wedding.slice(4);
    const anniversary = moment.utc(current, 'YYYY-MM-DD', true);
    if (previous >= wedding && moment.utc(previous, 'YYYY-MM-DD', true).isValid()
        && anniversary.isValid() && Math.abs(anniversary.diff(day, 'days')) <= 3) {
      return {current, previous};
    }
  }
}

export function useSeoulDate() {
  return useSWR('seoul-calendar-date', () => moment.tz('Asia/Seoul').format('YYYY-MM-DD'),
    {refreshInterval: 60000}).data;
}

export function useAnniversary(wedding?: string, coupleId?: number) {
  const today = useSeoulDate();
  const dates = wedding && today ? anniversaryDates(wedding, today) : undefined;
  const memories = useSWR(dates && coupleId ? ['anniversary-memories', coupleId, dates.previous] : null,
    async () => {
      const schedules = await getCalendarDailyApi(dates!.previous);
      return Array.from(new Set(schedules.map(s => s.memoryId).filter(id => id > 0)));
    });
  return {dates, ids: memories.data, error: memories.error, clockReady: !!today};
}

export function revisitStop(place: PlaceProps): PlannedStop {
  const lat = Number(place.y);
  const lng = Number(place.x);
  const located = place.y?.trim() && place.x?.trim() && Number.isFinite(lat) && Math.abs(lat)<=90
    && Number.isFinite(lng) && Math.abs(lng)<=180;
  return {name: place.placeName, address: place.roadAddressName || place.addressName || null,
    ...(located ? {lat,lng} : {})};
}
