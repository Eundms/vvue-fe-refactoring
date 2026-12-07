'use client';
import Link from 'next/link';
import PhotoCaption from '@components/atoms/wrapper/PhotoCaption';
import {useSession} from 'next-auth/react';
import {useSyncExternalStore} from 'react';
import {lastSeenLetter,subscribeToInboxVisits} from './inboxVisit';
import {BsMailboxFlag} from 'react-icons/bs';
import {IoMailOutline} from 'react-icons/io5';
import {Banner,Page,useMail,useBoundary} from './mail';

export function MailboxEntry() {
  const {data:session}=useSession();
  const owner=(session as {vvue?:{userId:number}}|null)?.vvue?.userId;
  const {data}=useMail<Page>('/me/letters?box=received');
  const seen=useSyncExternalStore(subscribeToInboxVisits,()=>lastSeenLetter(owner),()=>0);
  const fresh=data?.items.some(letter=>letter.id>seen && letter.state!=='READ');
  return <Link href="/myvvue/letters" aria-label={fresh?'내 편지함, 새 편지 도착':'내 편지함'}
    className="inline-flex h-11 shrink-0 items-center rounded-full text-navy-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy-500">
    <span className="relative inline-flex items-center gap-1 rounded-full bg-navy-50 px-2 py-1 text-xs font-semibold">
      <BsMailboxFlag size={16} aria-hidden/>편지함
      {fresh && <span aria-hidden className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-navy-400 ring-2 ring-white"/>}
    </span>
  </Link>;
}

export function ChristmasBanner({photo}: {photo?: HTMLImageElement}) {
  const {data,mutate}=useMail<Banner|null>('/event-banner');
  useBoundary(data?.nextChangeAt,mutate);
  if(!data) return null;
  const write='/myvvue/letters/write';
  const read='/myvvue/letters/'+(data.receivedId || data.sentId);
  return <PhotoCaption blurred photo={photo} className="absolute bottom-32 left-4 z-30 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-full px-3 text-sm">
    <Link className="inline-flex min-h-[44px] items-center gap-2" href={data.receivedId || data.sentId ? read : data.canSend ? write : '/myvvue/letters'}>
      <IoMailOutline aria-hidden size={16}/>
      {data.receivedId?'도착한 크리스마스 편지':data.sentId?'보낸 크리스마스 편지':data.canSend?'크리스마스 편지 쓰기':'내 편지함'}</Link>
    {data.receivedId && data.canSend && <Link href={write} className="inline-flex min-h-[44px] items-center underline">편지 쓰기</Link>}
  </PhotoCaption>;
}
