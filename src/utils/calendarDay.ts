import moment from 'moment';

// Calendar widgets use local Date objects to identify a cell, including on DST transitions.
export function calendarCell(day: string | null) {
  const parsed = moment(day ?? '', 'YYYY-MM-DD', true);
  return parsed.isValid() ? parsed.toDate() : new Date();
}

export function calendarDay(cell: Date) {
  return moment(cell).format('YYYY-MM-DD');
}
