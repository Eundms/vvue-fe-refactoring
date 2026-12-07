'use client';
import Link from 'next/link';
import {IoMailOutline,IoChevronForward} from 'react-icons/io5';
import {Banner,useMail,useBoundary} from './mail';

export function MailboxEntry() {
  const {data,mutate}=useMail<{count:number;nextChangeAt:number|null}>('/me/letters/summary');
  useBoundary(data?.nextChangeAt,mutate);
  return <Link href="/myvvue/letters" className="flex min-h-14 items-center gap-3 border-y border-gray-200 bg-white px-5">
    <IoMailOutline size={20} className="text-navy-600"/><strong>내 편지함</strong>
    <span className="ml-auto text-sm text-navy-600">{data && data.count>0 && '새 편지 '+data.count+'통'}</span><IoChevronForward/>
  </Link>;
}

export function ChristmasBanner() {
  const {data,mutate}=useMail<Banner|null>('/event-banner');
  useBoundary(data?.nextChangeAt,mutate);
  if(!data) return null;
  const write='/myvvue/letters/write';
  const read='/myvvue/letters/'+(data.receivedId || data.sentId);
  return <div className="absolute bottom-32 left-4 right-4 z-30 flex min-h-12 items-center gap-2 rounded-xl bg-white px-4 text-sm shadow-sm">
    <IoMailOutline className="text-navy-600" size={19}/>
    <Link className="flex-1 py-3 font-semibold" href={data.receivedId || data.sentId ? read : data.canSend ? write : '/myvvue/letters'}>
      {data.receivedId?'도착한 크리스마스 편지':data.sentId?'보낸 크리스마스 편지':data.canSend?'크리스마스 편지 쓰기':'내 편지함'}</Link>
    {data.receivedId && data.canSend && <Link href={write} className="py-3 text-navy-600">편지 쓰기</Link>}
  </div>;
}
