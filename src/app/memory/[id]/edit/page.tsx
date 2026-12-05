'use client';
import {useParams} from 'next/navigation';

import {type FormEvent, useRef, useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import useSWR from 'swr';
import Loading from '@components/atoms/loading/Loading';
import {editMemoryNote, getEachMemoryApi} from 'apis/memoryApi';
import {getUserInfoApi} from 'apis/userApi';

export default function EditMemoryPage() {
  const params = useParams<{id: string}>();
  const {id} = params;
  const router = useRouter();
  const {data: viewer, error: viewerError} = useSWR('myInfo', getUserInfoApi);
  const {data: memory, error: memoryError, mutate} = useSWR(id, () => getEachMemoryApi(Number(id)));
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const saving = useRef(false);
  const detailUrl = `/memory/${id}`;
  const viewerId = viewer?.data.id;

  if (!viewerError && !memoryError && (!viewer || !memory)) {
    return <Loading />;
  }

  const notes = memory && viewerId !== undefined ? [
    ...(memory.userMemories ?? []).filter(entry => entry.user.id === viewerId)
      .map(entry => ({...entry, kind: 'day' as const, label: '이날의 소감'})),
    ...(memory.placeMemories ?? []).flatMap(({place, comments}) => comments
      .filter(entry => entry.user.id === viewerId)
      .map(entry => ({...entry, kind: 'place' as const, label: place.placeName}))),
  ] : [];
  const fields = notes.map(note => {
    const key = `${note.kind}-${note.id}`;
    const original = saved[key] ?? note.comment ?? '';
    const value = drafts[key] ?? original;
    return {...note, key, value, changed: value.trim() !== original.trim()};
  });
  const changed = fields.filter(field => field.changed);
  const unavailable = Boolean(viewerError || memoryError || !memory || viewerId === undefined);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current || unavailable || !changed.length || changed.some(field => !field.value.trim())) return;
    saving.current = true;
    setBusy(true);
    setMessage('');
    let savedCount = 0;
    try {
      for (const field of changed) {
        const comment = field.value.trim();
        await editMemoryNote(Number(id), field.kind, field.id, comment);
        setSaved(previous => ({...previous, [field.key]: comment}));
        savedCount++;
      }
      await mutate();
      router.replace(detailUrl);
    } catch {
      setMessage(savedCount
        ? '일부 글을 저장했어요. 다시 누르면 남은 글을 저장해요.'
        : '글을 저장하지 못했어요. 다시 시도해 주세요.');
      if (savedCount) void mutate();
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return <main className="vvue-scroll h-full overflow-y-auto bg-navy-50 p-4">
    <form onSubmit={save} className="space-y-4">
      {memory?.scheduleInfo?.name && <p className="text-sm font-semibold text-navy-900">{memory.scheduleInfo.name}</p>}
      {unavailable ? <p role="alert">추억을 불러오지 못했어요.</p> : (
        fields.length === 0 ? <p>수정할 수 있는 내 글이 없어요.</p> :
          fields.map(field => (
            <div key={field.key} className="rounded-xl bg-white p-4">
              <label htmlFor={field.key} className="text-lg font-semibold text-navy-900">{field.label}</label>
              <textarea id={field.key} value={field.value} rows={4} maxLength={255} disabled={busy}
                className="mt-2 block w-full resize-y rounded-lg border border-slate-300 bg-slate-50 p-3 text-base"
                onChange={event => {
                  const value = event.target.value;
                  setDrafts(previous => ({...previous, [field.key]: value}));
                }} />
            </div>
          ))
      )}
      {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
      <div className="flex gap-3 pb-4">
        {!busy && <Link href={detailUrl} replace className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-white px-4 font-semibold text-navy-700">
          {unavailable || fields.length === 0 ? '추억 상세로' : '취소'}
        </Link>}
        {!unavailable && fields.length > 0 && (
          <button type="submit" disabled={busy || !changed.length || changed.some(field => !field.value.trim())}
            className="min-h-[44px] flex-1 rounded-lg bg-navy-600 px-4 font-semibold text-white disabled:opacity-50">
            {busy ? '저장 중…' : '저장하기'}
          </button>
        )}
      </div>
    </form>
  </main>;
}
