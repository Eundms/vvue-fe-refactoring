'use client';
import {useParams,useSearchParams} from 'next/navigation';
import {useCallback,useState} from 'react';
import {IoMailOutline} from 'react-icons/io5';
import {ActionButton} from '@components/atoms/button/ActionButton';
import {Envelope,dateLabel,request,useBoundary,useMail} from '../mail';

import LetterEditor from '../LetterEditor';

export default function LetterDetail() {
  const url='/letters/'+useParams().id;
  const {data,error,mutate}=useMail<Envelope>(url);
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  const params=useSearchParams();
  const [editing,setEditing]=useState(params.get('edit')==='1');
  const deadline = data ? Date.parse(data.opensAt) : 0;
  const editable = data?.state === 'SENT' && deadline > Date.now();
  const [expiredAt,setExpiredAt]=useState(0);
  const refreshAtOpening = useCallback(() => {
    setExpiredAt(deadline);
    setEditing(false);
    void mutate();
  }, [deadline,mutate]);
  useBoundary(deadline > expiredAt && (editable || data?.state==='LOCKED') ? deadline : null, refreshAtOpening);
  async function open() {
    setBusy(true);setFailed(false);
    try {
      await mutate(await request<Envelope>(url+'/open','POST'),false);
      window.dispatchEvent(new Event('vvue:mail'));
    } catch {setFailed(true);} finally {setBusy(false);}
  }
  if(error) return <div className="p-6">편지를 열 수 없어요. <ActionButton variant="quiet" onClick={()=>mutate()}>다시 확인</ActionButton></div>;
  if(!data) return <p className="p-6" role="status">봉투를 불러오고 있어요.</p>;
  if (editable && editing) return <LetterEditor key={data.id} initialBody={data.body ?? ''}
    label={data.peer+'에게 보낸 편지'} hint={dateLabel(data.opensAt)+' 0시까지 고칠 수 있어요.'}
    action="수정 저장하기" pendingAction="저장 중…" errorMessage="수정하지 못했어요. 공개 시간이 지났는지 확인해 주세요."
    onCancel={() => setEditing(false)} onSave={async body => {
      await mutate(await request<Envelope>(url,'PUT',{body}),false);
      setEditing(false);
    }} />;
  return <main className="h-full overflow-y-auto bg-white p-5">
    <article className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-6">
      <IoMailOutline size={32} className="mb-4 text-navy-600"/>
      <h2 className="vvue-type-section">{data.peer}{data.state==='SENT'?'에게 보낸':'님이 보낸'} {data.title}</h2>
      {data.body!=null?<p className="vvue-type-note mt-5 whitespace-pre-wrap">{data.body}</p>:
        data.state==='READY'?<ActionButton className="mt-5" disabled={busy} onClick={open}>봉투 열기</ActionButton>:
        <p className="mt-4 text-sm">{dateLabel(data.opensAt)} 0시에 열려요.</p>}
      {editable && <ActionButton variant="secondary" className="mt-5" onClick={()=>setEditing(true)}>편지 수정하기</ActionButton>}
      {failed && <p role="alert">봉투를 열지 못했어요. 다시 시도해 주세요.</p>}
    </article></main>;
}
