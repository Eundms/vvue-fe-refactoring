/** Older API responses contain a Seoul wall clock without an offset. */
export function formatNotificationTime(timestamp: string | number, now: number) {
  const input = typeof timestamp === 'string' && /^\d{4}-\d{2}-\d{2}T[\d:.]+$/.test(timestamp)
    ? timestamp + '+09:00' : timestamp;
  const date = new Date(input);
  if (!Number.isFinite(date.getTime())) return '';
  const minutes = Math.max(0, Math.floor((now - date.getTime()) / 60000));
  if (minutes < 1) return '방금 전';
  if (minutes < 60) return minutes + '분 전';
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + '시간 전';
  const days = Math.floor(hours / 24);
  if (days < 7) return days + '일 전';
  if (days < 30) return Math.floor(days / 7) + '주 전';
  if (days < 365) return Math.floor(days / 30) + '달 전';
  return new Intl.DateTimeFormat('ko-KR', {dateStyle: 'medium'}).format(date);
}
