import api from 'apis';
import {useQuery} from '@tanstack/react-query';
import {useSession} from 'next-auth/react';
import {usePaired} from 'context/CoupleGate';

export type Item = {
  id: number;
  authorId: number;
  title: string;
  completedOn: string | null;
  version: number;
};
type Board = {coupleId: number; today: string; items: Item[]};

export class BucketError extends Error {
  constructor(readonly status: number) { super('Bucket request failed'); }
}

export async function bucketRequest(method: 'GET'|'POST'|'PUT'|'DELETE', path = '', data?: object) {
  const res = await api.request<Board>({method, url:'/bucket' + path, data});
  if (res.status !== 200 || !Array.isArray(res.data?.items)) throw new BucketError(res.status);
  return res.data;
}

export function useBucket() {
  const {data: session} = useSession();
  const me = (session as {vvue?:{userId:number}} | null)?.vvue?.userId;
  const paired = usePaired();
  const key = ['bucket', me] as const;
  const result = useQuery({
    queryKey:key, queryFn:()=>bucketRequest('GET'), enabled:paired && !!me,
    cacheTime:0, retry:false, refetchOnWindowFocus:true,
    // Catch changes from a different API replica or a disconnected SSE stream.
    refetchInterval:15000,
  });
  return {key, me, board:paired && !result.error ? result.data : undefined,
    error:result.error, retry:result.refetch};
}
