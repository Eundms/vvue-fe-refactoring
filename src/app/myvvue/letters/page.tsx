'use client';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {IoMailOutline,IoMailOpenOutline} from 'react-icons/io5';
import {ActionButton} from '@components/atoms/button/ActionButton';
import {useEffect,useRef} from 'react';
import {useSession} from 'next-auth/react';
import useSWRInfinite from 'swr/infinite';
import {markInboxSeen} from './inboxVisit';
import {Page,dateLabel,request,useBoundary} from './mail';

function MailboxList({box,owner}:{box:string;owner:number}) {
  const list=useRef<HTMLDivElement>(null);
  const key='vvue:mail-scroll:'+owner+':'+box;
  const restored=useRef(false);
  const {data,error,mutate,size,setSize,isValidating}=useSWRInfinite<Page>(
    (i,previous:Page|null)=>i && !previous?.nextCursor ? null :
      ['mail',owner,'/me/letters?box='+box+(i?'&cursor='+previous!.nextCursor:'')],
    ([,,url]:[string,number,string])=>request<Page>(url)
  );
  useEffect(()=>{
    const refresh=()=>{void mutate();};
    window.addEventListener('vvue:mail',refresh);
    return ()=>window.removeEventListener('vvue:mail',refresh);
  },[mutate]);
  useEffect(()=>{
    if(restored.current || !data || !list.current) return;
    const saved=Number(sessionStorage.getItem(key) ?? 0);
    list.current.scrollTop=saved;
    if(list.current.scrollTop>=saved || !data.at(-1)?.nextCursor) restored.current=true;
    else if(!isValidating) void setSize(size+1);
  },[data,isValidating,size,setSize,key]);
  useEffect(()=>{
    if(box!=='received' || !data?.[0]?.items.length) return;
    const newest=Math.max(...data[0].items.map(letter=>letter.id));
    const acknowledge=()=>{if(document.visibilityState==='visible') markInboxSeen(owner,newest);};
    acknowledge();
    document.addEventListener('visibilitychange',acknowledge);
    return ()=>document.removeEventListener('visibilitychange',acknowledge);
  },[box,data,owner]);
  const items=data?.flatMap(page=>page.items) ?? [];
  const locked=items.filter(m=>m.state==='LOCKED').map(m=>Date.parse(m.opensAt));
  useBoundary(locked.length?Math.min(...locked):null,mutate);
  let previousYear='';
  return <div ref={list} className="min-h-0 flex-1 overflow-y-auto" onScroll={e=>{
    if(restored.current) sessionStorage.setItem(key,String(e.currentTarget.scrollTop));
  }}>
    {!data && !error && <p role="status" className="p-5">편지를 불러오고 있어요.</p>}
    {data && !items.length && <p className="py-16 text-center text-gray-600">아직 {box==='received'?'받은':'보낸'} 편지가 없어요.</p>}
    {items.map(m=>{
      const year=new Intl.DateTimeFormat('ko-KR',{year:'numeric',timeZone:'Asia/Seoul'}).format(new Date(m.sentAt));
      const heading=year!==previousYear; previousYear=year;
      const status={LOCKED:dateLabel(m.opensAt)+'에 열려요',READY:'열어보기',READ:'읽음',SENT:'보냄'}[m.state];
      return <div key={m.id}>{heading && <h2 className="border-b py-3 font-semibold">{year}</h2>}
        <Link href={'/myvvue/letters/'+m.id} className="flex items-center gap-3 border-b py-4">
          {m.state==='READ'?<IoMailOpenOutline size={23}/>:<IoMailOutline size={23} className="text-navy-600"/>}
          <span className="min-w-0 flex-1"><strong className="block text-sm">{m.peer}{box==='sent'?'에게 보낸':'님이 보낸'} {m.title}</strong>
            <small>{dateLabel(m.sentAt)}</small></span><small className="text-navy-600">{status}</small>
        </Link></div>;
    })}
    {error?<ActionButton variant="quiet" onClick={()=>mutate()}>다시 불러오기</ActionButton>:
      data?.at(-1)?.nextCursor && <ActionButton variant="quiet" disabled={isValidating} onClick={()=>setSize(size+1)}>더 보기</ActionButton>}
  </div>;
}

export default function Mailbox() {
  const box=useSearchParams().get('box')==='sent'?'sent':'received';
  const {data:session}=useSession();
  const owner=(session as {vvue?:{userId:number}}|null)?.vvue?.userId;
  return <main className="flex h-full flex-col bg-white px-4"><nav aria-label="편지함 선택" className="flex">
    {['received','sent'].map((value,i)=><Link key={value} href={'/myvvue/letters?box='+value} replace
      aria-current={value===box?'page':undefined} className={'w-1/2 border-b-2 py-4 text-center '+(value===box?'border-navy-500 text-navy-600':'border-gray-200')}>{i?'보낸 편지':'받은 편지'}</Link>)}</nav>
    {owner && <MailboxList key={owner+box} owner={owner} box={box}/>}</main>;
}
