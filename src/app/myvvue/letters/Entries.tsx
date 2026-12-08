'use client';
import Link from 'next/link';
import PhotoCaption from '@components/atoms/wrapper/PhotoCaption';
import {useSession} from 'next-auth/react';
import {useState,useSyncExternalStore} from 'react';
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

export function LetterBanner({photo}: {photo?: HTMLImageElement}) {
  const {data,mutate}=useMail<Banner[]>('/event-banners');
  const [choice,setChoice]=useState<number>();
  const day = 86400000;
  const seoulOffset = 9 * 3600000;
  const nextMidnight = (Math.floor((Date.now()+seoulOffset)/day)+1)*day-seoulOffset;
  useBoundary(Math.min(nextMidnight,...(data ?? []).map(item=>item.nextChangeAt)),mutate);
  const banner = data?.find(item=>item.occurrenceId===choice) ?? data?.[0];
  if (!banner) return null;
  const {receivedId,sentId,canSend,occurrenceId,title}=banner;
  const write='/myvvue/letters/write?occurrenceId='+occurrenceId;
  const opensLater = Date.parse(banner.opensAt)>Date.now();
  const anniversary = banner.campaignCode==='anniversary-letter';
  const heading = anniversary && !opensLater ? '오늘은 우리 기념일이에요' : title;
  return <PhotoCaption blurred photo={photo} className="absolute bottom-32 left-4 z-30 max-w-[calc(100%-2rem)] rounded-2xl px-3 py-1 text-sm">
    <div className="flex min-h-[44px] items-center gap-2">
      <IoMailOutline aria-hidden size={16}/>
      {data && data.length>1 ? <select aria-label="편지 이벤트 선택" className="min-h-[44px] bg-transparent font-semibold"
        value={occurrenceId} onChange={event=>setChoice(Number(event.target.value))}>
        {data.map(item=><option className="bg-white text-gray-900" key={item.occurrenceId} value={item.occurrenceId}>{item.title}</option>)}
      </select> : <span>{heading}</span>}
      {sentId && opensLater && <Link href={'/myvvue/letters/'+sentId}
        aria-label={'보냄 · '+title+' 상세 보기'}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-0.5 text-xs underline underline-offset-2">
        보냄<span aria-hidden="true">›</span>
      </Link>}
    </div>
    <div className="flex flex-wrap items-center gap-x-4">
      {receivedId && <Link className="inline-flex min-h-[44px] items-center underline" href={'/myvvue/letters/'+receivedId}>{opensLater?'받은 봉투 보기':'봉투 열기'}</Link>}
      {canSend && <Link className="inline-flex min-h-[44px] items-center underline" href={write}>편지 쓰기</Link>}
      {sentId && !opensLater && <Link className="inline-flex min-h-[44px] items-center underline" href={'/myvvue/letters/'+sentId}>보낸 편지 보기</Link>}
    </div>
  </PhotoCaption>;
}
