'use client';

import {useEffect, useRef, useState, type FormEvent} from 'react';
import moment from 'moment';
import {ActionButton} from '@components/atoms/button/ActionButton';
import MainCalendar from '@components/molecules/calendar/MainCalendar';
import {modifyUserInfoApi} from 'apis/userApi';
import type {EditableFact} from './ProfileDetail';
import styles from './profileFactSheet.module.css';

type Props = {field: EditableFact; value: string; close: () => void; refresh: () => Promise<void>};

export default function ProfileFactSheet({field, value, close, refresh}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const birthday = field === 'birthday';
  const changed = draft.trim() !== value;
  const title = birthday ? '생일 수정' : '상태메시지 수정';

  useEffect(()=>{
    const element = dialog.current!;
    element.showModal();
    element.querySelector('input')?.focus();
    return () => element.close();
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy || !changed) return;
    setBusy(true);
    setError(false);
    try {
      await modifyUserInfoApi(birthday ? {birthday: draft} : {statusMessage: draft.trim()});
      await refresh();
      close();
    } catch {
      setError(true);
      setBusy(false);
    }
  }

  return <dialog ref={dialog} aria-labelledby="edit-fact-title"
    onCancel={e=>{e.preventDefault(); if (!busy) close();}}
    onClick={e=>{if (!busy && e.target === dialog.current) close();}}
    className="fixed inset-x-0 bottom-0 top-auto mx-auto mb-0 max-h-[92dvh] w-full max-w-[500px] overflow-auto rounded-t-3xl bg-white p-0 text-gray-900 backdrop:bg-[rgba(15,28,49,0.34)]">
    <form onSubmit={save} className={styles.form}>
      <div className="flex items-center justify-between">
        <h2 id="edit-fact-title" className="vvue-type-header-title">{title}</h2>
        {birthday ? <span className="text-sm font-semibold text-navy-700">{draft.replaceAll('-', '. ')}</span>
          : <span className="text-sm text-gray-600">{draft.length} / 80</span>}
      </div>
      {birthday
        ? <MainCalendar isProfile maxDate={new Date()} bottomType="YES" value={draft ? moment(draft, 'YYYY-MM-DD').toDate() : new Date()}
            handleDateChange={(date: Date)=>{if (!busy) setDraft(moment(date).format('YYYY-MM-DD'));}} />
        : <input type="text" aria-label="한 줄 상태메시지" maxLength={80} value={draft} disabled={busy}
            onChange={e=>setDraft(e.target.value)} placeholder="지금의 기분을 남겨보세요"
            className="h-12 w-full rounded-lg bg-navy-50 px-3 outline-none focus:ring-1 focus:ring-navy-100" />}
      {error && <p role="alert" className="text-sm text-red-700">저장하지 못했어요. 다시 시도해 주세요.</p>}
      <div className="flex gap-2">
        <ActionButton variant="secondary" className="flex-1" onClick={close} disabled={busy}>취소</ActionButton>
        <ActionButton type="submit" className="flex-1" disabled={!changed || busy}>{busy ? '저장 중' : '저장하기'}</ActionButton>
      </div>
    </form>
  </dialog>;
}
