import moment from 'moment-timezone';
import type {ScheduleTotalProps} from 'apis/schedulesApi';

export function memoryEntry(visit?: ScheduleTotalProps) {
  if (!visit || visit.scheduleResDto.personalOwnerId != null) return;
  const {id, curDate, scheduleName} = visit.scheduleResDto;
  if (visit.wroteMemory && visit.memoryId) {
    return {action:'edit', label:'내 추억 수정', href:`/memory/${visit.memoryId}/edit`} as const;
  }
  if (!curDate || curDate > moment().tz('Asia/Seoul').format('YYYY-MM-DD')) return;
  const query = new URLSearchParams({scheduleId:String(id), scheduleName, scheduleDate:curDate});
  return {action:'add', label:'추억 남기기', href:`/memory/create?${query}`} as const;
}
