'use client';
import api from 'apis';
import useSWR from 'swr';
import {useSession} from 'next-auth/react';
import {useEffect} from 'react';

export interface Envelope {id:number; title:string; peer:string; sentAt:string; opensAt:string; state:'SENT'|'LOCKED'|'READY'|'READ'; body:string|null}
export interface Page {items:Envelope[]; nextCursor:string|null}
export interface Banner {campaignCode:string; opensAt:string; occurrenceId:number; title:string; canSend:boolean; receivedId:number|null; sentId:number|null; nextChangeAt:number}
export function dateLabel(date:string) {
  return new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric'}).format(new Date(date));
}
export async function request<T>(url:string,method='GET',body?:unknown):Promise<T> {
  const res=await api.request({url,method,data:body});
  if(res.status!==200) throw Error(String(res.status));
  return res.data;
}
export function useMail<T>(url:string|null) {
  const {data:session}=useSession();
  const owner=(session as {vvue?:{userId:number}} | null)?.vvue?.userId;
  const result=useSWR<T>(url && owner ? ['mail',owner,url] : null,()=>request<T>(url!));
  const {mutate}=result;
  useEffect(()=>{
    const refresh=()=>{void mutate();};
    window.addEventListener('vvue:mail',refresh);
    return ()=>window.removeEventListener('vvue:mail',refresh);
  },[mutate]);
  return result;
}
export function useBoundary(at:number|null|undefined,refresh:()=>unknown) {
  useEffect(()=>{
    if(!at) return;
    const timer=window.setTimeout(()=>refresh(),Math.min(2147483647,Math.max(1000,at-Date.now()+100)));
    return ()=>clearTimeout(timer);
  },[at,refresh]);
}
