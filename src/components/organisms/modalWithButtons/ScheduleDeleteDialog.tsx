'use client';

import {useEffect, useRef, useState} from 'react';
import {ActionButton} from '@components/atoms/button/ActionButton';
import {deleteScheduleApi} from 'apis/schedulesApi';

export default function ScheduleDeleteDialog({id, repeating, onClose, onDeleted}: {
  id: number; repeating: boolean; onClose: () => void; onDeleted: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  async function confirm() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setFailed(false);
    try {
      await deleteScheduleApi(id);
      onDeleted();
    } catch {
      pending.current = false;
      setBusy(false);
      setFailed(true);
    }
  }
  return <dialog ref={dialog} aria-labelledby="delete-schedule-title" onCancel={event => {
    event.preventDefault();
    if (!pending.current) onClose();
  }} className="m-auto w-[min(90vw,22rem)] rounded-2xl bg-white p-5 backdrop:bg-black/50">
    <h2 id="delete-schedule-title" className="text-lg font-semibold">{repeating ? '이후 반복을 종료할까요?' : '일정을 삭제할까요?'}</h2>
    <p className="my-3 text-sm text-gray-700">{repeating ? '오늘까지의 일정과 추억은 남고, 내일부터 반복되지 않아요.' : '이 일정에 연결된 추억도 함께 삭제돼요.'}</p>
    {failed && <p role="alert">삭제하지 못했어요. 다시 시도해 주세요.</p>}
    <div className="mt-4 flex justify-end gap-2">
      <ActionButton autoFocus variant="secondary" disabled={busy} onClick={onClose}>취소</ActionButton>
      <ActionButton variant="danger" disabled={busy} onClick={confirm}>{busy ? '처리 중…' : repeating ? '반복 종료' : '일정 삭제'}</ActionButton>
    </div>
  </dialog>;
}
