'use client';
import {useParams} from 'next/navigation';
import {useState} from 'react';
import {IoMailOutline} from 'react-icons/io5';
import {ActionButton} from '@components/atoms/button/ActionButton';
import {Envelope,dateLabel,request,useBoundary,useMail} from '../mail';

export default function LetterDetail() {
  const url='/letters/'+useParams().id;
  const {data,error,mutate}=useMail<Envelope>(url);
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  useBoundary(data?.state==='LOCKED'?Date.parse(data.opensAt):null,mutate);
  async function open() {
    setBusy(true);setFailed(false);
    try {
      await mutate(await request<Envelope>(url+'/open','POST'),false);
      window.dispatchEvent(new Event('vvue:mail'));
    } catch {setFailed(true);} finally {setBusy(false);}
  }
  if(error) return <div className="p-6">편지를 열 수 없어요. <ActionButton variant="quiet" onClick={()=>mutate()}>다시 확인</ActionButton></div>;
  if(!data) return <p className="p-6" role="status">봉투를 불러오고 있어요.</p>;
  return <main className="h-full overflow-y-auto bg-white p-5">
    <article className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-6">
      <IoMailOutline size={32} className="mb-4 text-navy-600"/>
      <h2 className="vvue-type-section">{data.peer}{data.state==='SENT'?'에게 보낸':'님이 보낸'} {data.title}</h2>
      {data.body!=null?<p className="vvue-type-note mt-5 whitespace-pre-wrap">{data.body}</p>:
        data.state==='READY'?<ActionButton className="mt-5" disabled={busy} onClick={open}>봉투 열기</ActionButton>:
        <p className="mt-4 text-sm">{dateLabel(data.opensAt)} 0시에 열려요.</p>}
      {failed && <p role="alert">봉투를 열지 못했어요. 다시 시도해 주세요.</p>}
    </article></main>;
}
