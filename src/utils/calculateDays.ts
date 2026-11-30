import moment from 'moment-timezone';

function daysUntil(date: string, today = moment.tz('Asia/Seoul').format('YYYY-MM-DD')) {
  return moment.utc(date, 'YYYY-MM-DD', true).diff(moment.utc(today, 'YYYY-MM-DD', true), 'days');
}

export function scheduleCountdown(date: string) {
  const remaining = daysUntil(date);
  if (!Number.isFinite(remaining)) return '';
  return remaining === 0 ? 'D-day' : remaining > 0 ? `D-${remaining}` : `D+${-remaining}`;
}

export function weddingCaption(date: string) {
  const remaining = daysUntil(date);
  if (!Number.isFinite(remaining)) return '';
  return remaining > 0 ? `결혼까지 D-${remaining}` : `함께한 지 ${1 - remaining}일째`;
}
