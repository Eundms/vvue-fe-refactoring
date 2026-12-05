import moment from 'moment-timezone';

export type Milestone = {date: string; name: string};

export function milestones(wedding: string, today: string): Milestone[] {
  const start = moment.utc(wedding, 'YYYY-MM-DD', true);
  const now = moment.utc(today, 'YYYY-MM-DD', true);
  if (!start.isValid() || !now.isValid()) return [];
  const end = moment.max(start, now).clone().add(1, 'year');
  const days = end.diff(start, 'days') + 1;
  const items: Milestone[] = [{date:wedding, name:'결혼한 날'}];
  for (let count = 50; count <= days; count += count === 50 ? 50 : 100) {
    items.push({date:start.clone().add(count - 1, 'days').format('YYYY-MM-DD'), name:`우리 ${count}일`});
  }
  for (let year = start.year() + 1; year <= end.year(); year++) {
    const date = String(year) + wedding.slice(4);
    if (date <= end.format('YYYY-MM-DD') && moment.utc(date, 'YYYY-MM-DD', true).isValid()) {
      items.push({date, name:`결혼 ${year - start.year()}주년`});
    }
  }
  return items.sort((a,b) => a.date.localeCompare(b.date));
}
