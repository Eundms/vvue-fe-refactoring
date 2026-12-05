'use client';

import {useRef, useState} from 'react';
import Link from 'next/link';
import {useParams, useRouter} from 'next/navigation';
import {useForm} from 'react-hook-form';
import useSWR from 'swr';
import Loading from '@components/atoms/loading/Loading';
import {MainWrapper} from '@components/atoms/wrapper/MainWrapper';
import {MemoryCommentInput, MemoryForm} from '@components/memory/MemoryForm';
import {editMemoryNote, getEachMemoryApi} from 'apis/memoryApi';
import {getUserInfoApi} from 'apis/userApi';

type Note = {id: number; kind: 'day' | 'place'; comment: string; placeName?: string};

export default function EditMemoryPage() {
  const {id} = useParams<{id: string}>();
  const {data: viewer, error: viewerError} = useSWR('myInfo', getUserInfoApi);
  const {data: memory, error: memoryError, mutate} = useSWR(id, () => getEachMemoryApi(Number(id)));
  const viewerId = viewer?.data.id;
  const unavailable = viewerError || memoryError;

  if (!unavailable && (!viewer || !memory)) return <Loading />;

  const notes: Note[] = !unavailable && memory && viewerId !== undefined ? [
    ...(memory.placeMemories ?? []).flatMap(({place, comments}) => comments
      .filter(entry => entry.user.id === viewerId)
      .map(({id, comment}) => ({id, comment, kind: 'place' as const, placeName: place.placeName}))),
    ...(memory.userMemories ?? []).filter(entry => entry.user.id === viewerId)
      .map(({id, comment}) => ({id, comment, kind: 'day' as const})),
  ] : [];

  if (!notes.length) {
    return <main className="space-y-4 p-4">
      <p role={unavailable ? 'alert' : undefined}>
        {unavailable ? '추억을 불러오지 못했어요.' : '수정할 수 있는 내 글이 없어요.'}
      </p>
      <Link href={`/memory/${id}`} replace className="text-navy-700">추억 상세로</Link>
    </main>;
  }

  return <EditMemoryForm key={id + ':' + viewerId} id={id} notes={notes} refresh={() => mutate()} />;
}

function EditMemoryForm({id, notes: initialNotes, refresh}: {
  id: string;
  notes: Note[];
  refresh: () => Promise<unknown>;
}) {
  const router = useRouter();
  const detailUrl = `/memory/${id}`;
  const [notes] = useState(initialNotes);
  const form = useForm({defaultValues: {comments: notes.map(note => note.comment ?? '')}});
  const [saved, setSaved] = useState<Record<number, string>>({});
  const [message, setMessage] = useState('');
  const saving = useRef(false);
  const {isSubmitting} = form.formState;

  function changedNotes(comments: string[]) {
    return notes.flatMap((note, index) => {
      const comment = comments[index].trim();
      const original = saved[index] ?? (note.comment ?? '').trim();
      return comment === original ? [] : [{...note, index, comment}];
    });
  }

  const changed = changedNotes(form.watch('comments'));
  const onSubmit = form.handleSubmit(async ({comments}) => {
    const pending = changedNotes(comments);
    if (saving.current || !pending.length || pending.some(note => !note.comment)) return;
    saving.current = true;
    setMessage('');
    let savedCount = 0;
    try {
      for (const {kind, id: entryId, index, comment} of pending) {
        await editMemoryNote(Number(id), kind, entryId, comment);
        setSaved(previous => ({...previous, [index]: comment}));
        savedCount++;
      }
      await refresh();
      router.replace(detailUrl);
    } catch {
      setMessage(savedCount
        ? '일부 글을 저장했어요. 다시 누르면 남은 글을 저장해요.'
        : '글을 저장하지 못했어요. 다시 시도해 주세요.');
      if (savedCount) void refresh();
    } finally {
      saving.current = false;
    }
  });

  const fields = notes.map((note, index) => ({
    ...note,
    input: <MemoryCommentInput key={note.id} kind={note.kind} id={`edit-memory-${note.kind}-${note.id}`}
      inputName={`comments.${index}`} form={form} disabled={isSubmitting} maxLength={255} />,
  }));
  const places = fields.filter(note => note.kind === 'place');
  const day = fields.filter(note => note.kind === 'day');

  return <MemoryForm id="editMemory" onSubmit={onSubmit}
    disabled={isSubmitting || !changed.length || changed.some(note => !note.comment)}
    places={places.length > 0 && places.map(note => (
      <MainWrapper primary round="all" key={note.id}>
        <h2 className="w-full rounded-lg bg-white p-3 font-semibold">{note.placeName}</h2>
        {note.input}
      </MainWrapper>
    ))}
    day={day.length > 0 && day.map(note => note.input)}
    cancel={!isSubmitting && <Link href={detailUrl} replace
      className="inline-flex shrink-0 items-center rounded-lg bg-white px-4 font-semibold text-navy-700">취소</Link>}
    feedback={<>
      {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
      {isSubmitting && <p role="status">저장 중…</p>}
    </>} />;
}
