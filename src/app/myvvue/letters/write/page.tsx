'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {ActionButton} from '@components/atoms/button/ActionButton';
import {Banner,request,useMail} from '../mail';

export default function WriteLetter() {
  const {data,error,mutate}=useMail<Banner|null>('/event-banner');
  const [body,setBody]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const router=useRouter();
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
  return <main className="h-full overflow-y-auto p-5"><label className="block font-semibold" htmlFor="letter-body">상대에게 보내는 크리스마스 편지</label>
    <textarea id="letter-body" className="vvue-type-note my-4 min-h-56 w-full rounded-xl border border-blue-100 bg-blue-50 p-4" maxLength={2000} value={body} onChange={e=>setBody(e.target.value)}/>
    <p className="mb-3 text-sm text-gray-600">상대는 12월 25일 0시부터 읽을 수 있어요.</p>
    <ActionButton disabled={busy || !body.trim()} onClick={send}>편지 보내기</ActionButton>{message && <p role="alert">{message}</p>}</main>;
}
