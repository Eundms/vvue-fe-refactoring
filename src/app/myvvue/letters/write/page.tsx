'use client';
import LetterEditor from '../LetterEditor';
import {useRouter} from 'next/navigation';
import {ActionButton} from '@components/atoms/button/ActionButton';
import {Banner,request,useMail} from '../mail';

export default function WriteLetter() {
  const {data,error,mutate}=useMail<Banner|null>('/event-banner');
  const router=useRouter();
  if(error) return <ActionButton variant="quiet" onClick={()=>mutate()}>다시 불러오기</ActionButton>;
  if(data===undefined) return <p className="p-5">편지지를 준비하고 있어요.</p>;
  if(!data?.canSend) return <p className="p-5">지금은 새 편지를 보낼 수 없어요.</p>;
  return <LetterEditor label="상대에게 보내는 크리스마스 편지" hint="12월 25일 0시부터 상대가 열어볼 수 있어요."
    action="편지 보내기" pendingAction="보내는 중…" errorMessage="편지를 보내지 못했어요. 발송 기간과 보낸 편지를 확인해 주세요."
    onSave={async body => {
      const id = await request<number>('/event-occurrences/'+data.occurrenceId+'/letters','POST',{body});
      window.dispatchEvent(new Event('vvue:mail'));
      router.replace('/myvvue/letters/'+id);
    }} />;
}
