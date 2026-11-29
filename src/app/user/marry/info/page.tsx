'use client';
import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import api from 'apis';
import { getMarriedInfoApi } from 'apis/marriedApi';
import { getImageId } from 'utils/uploadImage';
import StoredImage from '@components/atoms/image/StoredImage';
import defaultCover from 'assets/defaultMainImg.png';

export default function HomeSettings() {
  const router = useRouter();
  const { data, mutate } = useSWR('marriedInfo', getMarriedInfoApi);
  const home = data?.data;
  const [files, setFiles] = useState<FileList>();
  const [preview, setPreview] = useState('');
  const [anniversary, setAnniversary] = useState<string>();
  const [name, setName] = useState<string>();
  const [date, setDate] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!files?.length) return;
    const url = URL.createObjectURL(files[0]);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [files]);
  const label = name ?? home?.homeDayName ?? '';
  const when = date ?? home?.homeDayDate ?? '';
  const changedDay = name !== undefined || date !== undefined;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const pictureId = files?.length ? await getImageId(files, 'MARRIED_RELATED') : undefined;
      if (files?.length && !pictureId) throw new Error();
      const day = changedDay ? { name: label.trim(), date: when } : undefined;
      const result = await api.patch('/married/home', { pictureId, day, marriedDay: anniversary });
      if (result.status !== 204) throw new Error();
      await mutate();
      router.replace('/main');
    } catch {
      setError('저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  }
  return <main className="h-full overflow-y-auto bg-white px-5 py-5 text-gray-900">
    <Link href="/main" className="text-sm text-navy-700">‹ 홈으로</Link>
    <h1 className="mt-5 text-xl font-bold">우리 부부 정보</h1>
    <form onSubmit={save} className="mt-5 space-y-5">
      <section><h2 className="mb-2 font-semibold">우리 사진</h2>
        <div className="relative h-40 overflow-hidden rounded-2xl bg-navy-50">
          <StoredImage src={preview || home?.picture?.url || defaultCover} alt="홈 사진 미리보기" fill unoptimized className="object-cover" />
        </div>
        <label className="mt-2 inline-block cursor-pointer rounded-lg bg-navy-50 px-4 py-2 text-sm">사진 선택
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" className="sr-only" onChange={e=>{if(e.target.files?.length)setFiles(e.target.files);}} />
        </label>
      </section>
      <label className="block font-semibold">결혼기념일<input type="date" value={anniversary ?? home?.marriedDay ?? ''} onChange={e=>setAnniversary(e.target.value || undefined)} className="mt-2 block w-full rounded-lg border p-3 font-normal"/></label>
      <details open={home?.homeDayDate ? true : undefined} className="space-y-2"><summary className="cursor-pointer font-semibold">다른 대표 디데이 설정</summary>
        <label className="block text-sm">이름<input value={label} maxLength={40} placeholder="예: 우리의 첫 여행" onChange={e=>setName(e.target.value)} className="mt-1 block w-full rounded-lg border p-3"/></label>
        <label className="block text-sm">날짜<input type="date" value={when} onChange={e=>setDate(e.target.value)} className="mt-1 block w-full rounded-lg border p-3"/></label>
      </details>
      {error && <p role="alert">{error}</p>}
      <button disabled={!home || saving || (!files && !changedDay && !anniversary) || (changedDay && (!when || !label.trim()))} className="w-full rounded-xl bg-navy-500 p-3 font-semibold text-white disabled:opacity-50">{saving ? '저장 중…' : '저장하기'}</button>
      <Link className="block text-center text-sm text-gray-700" href="/main">나중에</Link>
    </form>
  </main>;
}
