'use client';
import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import api from 'apis';
import { getMarriedInfoApi } from 'apis/marriedApi';
import { getImageId } from 'utils/uploadImage';
import StoredImage from '@components/atoms/image/StoredImage';
import { IoImages } from 'react-icons/io5';
import moment from 'moment';
import { DateItem } from '@components/atoms/item/DateItem';
import FontSelector from '@components/atoms/fontSelector/FontSelector';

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
  const photo = preview || home?.picture?.url;
  const firstSetup = !home?.picture && !home?.marriedDay && !home?.homeDayDate;
  const weddingDate = anniversary ?? home?.marriedDay;
  return <main className="h-full overflow-y-auto bg-white text-gray-900">
    <form onSubmit={save} className="flex min-h-full flex-col px-4 pb-6 pt-12 sm:pt-20">
      <section className="pb-2">
        <h1 className="mb-2"><FontSelector fontInfo="jua-regular-md">홈 화면</FontSelector></h1>
        <label className="relative mx-auto flex h-[200px] w-[200px] cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-navy-50 text-navy-200 focus-within:ring-2 focus-within:ring-navy-400">
          {photo ? <StoredImage src={photo} alt="홈 사진 미리보기" fill unoptimized className="object-cover" /> : <IoImages size={24} aria-hidden />}
          <input aria-label="홈 사진 선택" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" className="sr-only" onChange={e=>{if(e.target.files?.length)setFiles(e.target.files);}} />
        </label>
      </section>
      <DateItem isProfile value={weddingDate ? moment(weddingDate, 'YYYY-MM-DD').toDate() : null}
        handleDateChange={(chosen: Date) => setAnniversary(moment(chosen).format('YYYY-MM-DD'))}>결혼기념일</DateItem>
      <p className="mb-4 text-center text-sm text-gray-600">두 사람의 홈에 함께 표시돼요.</p>
      <details open={home?.homeDayDate ? true : undefined} className="space-y-2"><summary className="cursor-pointer font-semibold">다른 대표 디데이 설정</summary>
        <label className="block text-sm">이름<input value={label} maxLength={40} placeholder="예: 우리의 첫 여행" onChange={e=>setName(e.target.value)} className="mt-1 block w-full rounded-lg border p-3"/></label>
        <label className="block text-sm">날짜<input type="date" value={when} onChange={e=>setDate(e.target.value)} className="mt-1 block w-full rounded-lg border p-3"/></label>
      </details>
      {error && <p role="alert">{error}</p>}
      <div className="mt-auto space-y-3 pt-6"><button disabled={!home || saving || (!files && !changedDay && !anniversary) || (changedDay && (!when || !label.trim()))} className="w-full rounded-lg bg-navy-400 py-2 font-semibold text-white disabled:opacity-50">{saving ? '저장 중…' : firstSetup ? '시작하기' : '저장하기'}</button>
      <Link className="block text-center text-sm text-gray-700" href="/main">{firstSetup ? '나중에' : '홈으로'}</Link></div>
    </form>
  </main>;
}
