'use client';
import {useEffect, useRef, useState} from 'react';
import {useRouter} from 'next/navigation';
import {ActionButton} from '@components/atoms/button/ActionButton';
import {Banner,request,useMail} from '../mail';

const maxLength = 2000;

export default function WriteLetter() {
  const {data,error,mutate}=useMail<Banner|null>('/event-banner');
  const [body,setBody]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const router=useRouter();
  const panel = useRef<HTMLElement>(null);
  const canSend = data?.canSend;
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = panel.current;
    if (!element || !viewport) return;
    const resize = () => {
      const available = viewport.offsetTop + viewport.height - element.getBoundingClientRect().top;
      element.style.maxHeight = Math.max(0, available) + 'px';
    };
    resize();
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', resize);
    return () => {
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', resize);
    };
  }, [canSend, error]);

  async function send() {
    if(!data || !body.trim()) return;
    setBusy(true);setMessage('');
    try {
      const id=await request<number>('/event-occurrences/'+data.occurrenceId+'/letters','POST',{body:body.trim()});
      window.dispatchEvent(new Event('vvue:mail'));
      router.replace('/myvvue/letters/'+id);
    } catch {setBusy(false);setMessage('편지를 보내지 못했어요. 발송 기간과 보낸 편지를 확인해 주세요.');}
  }
  if(error) return <ActionButton variant="quiet" onClick={()=>mutate()}>다시 불러오기</ActionButton>;
  if(data===undefined) return <p className="p-5">편지지를 준비하고 있어요.</p>;
  if(!data?.canSend) return <p className="p-5">지금은 새 편지를 보낼 수 없어요.</p>;
  return (
    <main ref={panel} className="h-full overflow-y-auto px-4 py-5">
      <label htmlFor="letter-body" className="block font-semibold">상대에게 보내는 크리스마스 편지</label>
      <p id="letter-opens" className="mb-4 mt-1 text-sm text-gray-600">12월 25일 0시부터 상대가 열어볼 수 있어요.</p>
      <div className="rounded-xl border border-navy-100 bg-white focus-within:border-navy-400">
        <div className="relative">
          <div aria-hidden="true" className="vvue-type-note invisible min-h-[35svh] whitespace-pre-wrap px-4 py-3">{body}{' '}</div>
          <textarea id="letter-body" aria-describedby="letter-opens letter-count" rows={5}
            className="vvue-type-note absolute inset-0 h-full w-full resize-none rounded-xl bg-transparent px-4 py-3 focus:outline-none"
            placeholder="올해 너와 함께한 순간 중에…" maxLength={maxLength}
            value={body} onChange={event => setBody(event.target.value)} />
        </div>
        <p id="letter-count" className="px-4 pb-3 text-right text-sm tabular-nums text-gray-600">{body.length.toLocaleString('ko-KR')} / 2,000자</p>
      </div>
      {message && <p role="alert" className="mt-3">{message}</p>}
      <div className="mt-4 pb-[env(safe-area-inset-bottom)]">
        <ActionButton disabled={busy || !body.trim()} onClick={send}>{busy ? '보내는 중…' : '편지 보내기'}</ActionButton>
      </div>
    </main>
  );
}
