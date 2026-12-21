'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { IoBookOutline, IoLockClosedOutline, IoPencil, IoTrashOutline } from 'react-icons/io5';
import { ActionButton, ActionLink } from '@components/atoms/button/ActionButton';
import { clearDraft, deleteAnswer, getDraft, getRound, saveAnswer, TasteError, type TasteRound } from 'apis/tasteApi';
import { TasteScreen, TasteStatus, useTasteBack, useTasteData } from '../../TasteScreen';
import { Prompt, Reply } from '../../QuestionParts';
import AnswerEditor from '../../AnswerEditor';
import styles from '../../taste.module.css';

export default function QuestionPage() {
  const id = Number(useParams().id);
  const from = useSearchParams().get('from');
  const fromBook = from === 'me' || from === 'partner';
  const back = useTasteBack(fromBook ? '/taste-note/' + from : '/notification');
  const {data, error, unavailable, refetch, replace} = useTasteData('round:' + id, async userId => {
    if (!Number.isSafeInteger(id) || id < 1) throw new TasteError(404);
    const round = await getRound(id);
    if (round.id !== id || round.me.id !== userId) throw new TasteError(404);
    return round;
  });

  useEffect(() => {
    if (data?.revealed) clearDraft(data.me.id, data.id);
  }, [data]);

  if (!data) return <TasteStatus title="둘만의 질문" unavailable={unavailable} error={error} retry={refetch} onBack={back}/>;
  return <Question key={[data.me.id, id, !!data.myAnswer, data.revealed].join('-')} round={data}
    onBack={back} fromBook={fromBook} refresh={refetch} replace={replace}/>;
}

function Question({round, onBack, fromBook, refresh, replace}: {
  round: TasteRound;
  onBack: () => void;
  fromBook: boolean;
  refresh: () => void;
  replace: (value: TasteRound) => Promise<void>;
}) {
  const {me, partner, myAnswer, revealed, id} = round;
  const [editing, setEditing] = useState(() => !!getDraft(round)?.editing);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const pending = useRef(false);

  async function submit(request: () => Promise<TasteRound>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setFailed(false);
    try {
      const result = await request();
      clearDraft(me.id, id);
      await replace(result);
      setDeleting(false);
      setEditing(false);
      // The partner may have submitted between our PUT and its response.
      if (!result.revealed) refresh();
    } catch (error) {
      setFailed(true);
      if (error instanceof TasteError && [401, 403, 404, 409].includes(error.status)) refresh();
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  if (!revealed && (!myAnswer || editing)) {
    return <TasteScreen title={me.nickname + '에게 온 질문'} composing
      onBack={myAnswer ? () => setEditing(false) : onBack}>
      <AnswerEditor round={round} restored={getDraft(round)} busy={busy} failed={failed}
        onSubmit={input => submit(() => saveAnswer(id, input))}/>
    </TasteScreen>;
  }

  return <TasteScreen title={revealed ? '둘의 답' : '둘만의 질문'} onBack={onBack}>
    <div className={styles.exchange}>
      <Prompt round={round}/>
      {revealed && <Reply round={round}/>}
      <Reply round={round} mine/>
      {!revealed ? <>
        <ActionButton variant="quiet" className="-mt-4 self-end" onClick={() => {setEditing(true); setFailed(false);}}>
          <IoPencil size={15} aria-hidden/>{getDraft(round) ? '이어서 수정하기' : '내 답 수정하기'}
        </ActionButton>
        <div role="status" className="flex items-center justify-center gap-1 py-8 text-center text-sm text-gray-700">
          <IoLockClosedOutline size={15} aria-hidden/>{partner.nickname}도 답하면 둘의 답이 열려요.
        </div>
      </> : <>
        {myAnswer && !myAnswer.deleted && <ActionButton variant="quiet" className="-mt-4 self-end"
          onClick={() => {setDeleting(true); setFailed(false);}}>
          <IoTrashOutline aria-hidden size={15}/>내 답 삭제하기
        </ActionButton>}
        {deleting && <DeleteDialog busy={busy} failed={failed} close={() => setDeleting(false)}
          confirm={() => submit(() => deleteAnswer(id))}/>}
        <div className={styles.actions}>
          {fromBook ? <ActionButton className="w-full" onClick={onBack}>취향 노트로 돌아가기</ActionButton> : <>
            <ActionLink className="w-full" href={'/taste-note/partner?round=' + id}>
              <IoBookOutline size={20} aria-hidden/>{partner.nickname}의 취향 노트 보기
            </ActionLink>
            <div className="flex gap-2 pt-1.5">
              <ActionLink variant="quiet" className="flex-1" href={'/taste-note/me?round=' + id}>내 취향 노트 보기</ActionLink>
              <ActionLink variant="quiet" className="flex-1" href="/myvvue">나의쀼</ActionLink>
            </div>
          </>}
        </div>
      </>}
    </div>
  </TasteScreen>;
}

function DeleteDialog({busy, failed, close, confirm}: {
  busy: boolean;
  failed: boolean;
  close: () => void;
  confirm: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={dialog} aria-labelledby="delete-answer" className="m-auto w-[min(90vw,22rem)] rounded-2xl bg-white p-5 backdrop:bg-black/50"
    onCancel={event => {event.preventDefault(); if (!busy) close();}}>
    <h2 className="vvue-type-section" id="delete-answer">내 답을 삭제할까요?</h2>
    <p className="my-3 text-sm text-gray-700">내 취향 노트에서도 사라지고 되돌릴 수 없어요. 상대방의 답은 그대로 남아요.</p>
    {failed && <p role="alert">삭제하지 못했어요. 다시 시도해 주세요.</p>}
    <div className="mt-4 flex justify-end gap-2">
      <ActionButton autoFocus variant="secondary" disabled={busy} onClick={close}>취소</ActionButton>
      <ActionButton variant="danger" disabled={busy} onClick={confirm}>{busy ? '삭제 중…' : '삭제하기'}</ActionButton>
    </div>
  </dialog>;
}
