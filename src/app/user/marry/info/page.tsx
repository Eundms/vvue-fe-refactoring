'use client';
import { ActionButton, ActionLink } from '@components/atoms/button/ActionButton';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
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
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!files?.length) return;
    const url = URL.createObjectURL(files[0]);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [files]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const pictureId = files?.length ? await getImageId(files, 'MARRIED_RELATED') : undefined;
      if (files?.length && !pictureId) throw new Error();
      const result = await api.patch('/married/home', { pictureId, marriedDay: anniversary });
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
  const firstSetup = useSearchParams().get('setup') === '1';
  const weddingDate = anniversary ?? home?.marriedDay;
  return <main className="h-full overflow-y-auto bg-white text-gray-900">
    <form onSubmit={save} className="flex min-h-full flex-col px-4 pb-6 pt-12 sm:pt-20">
      <section className="pb-2">
        <h1 className="mb-2"><FontSelector variant="label">홈 화면</FontSelector></h1>
        <label className="relative mx-auto flex h-[200px] w-[200px] cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-navy-50 text-navy-200 focus-within:ring-2 focus-within:ring-navy-400">
          {photo ? <StoredImage src={photo} alt="홈 사진 미리보기" fill unoptimized className="object-cover" /> : <IoImages size={24} aria-hidden />}
          <input aria-label="홈 사진 선택" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" className="sr-only" onChange={e=>{if(e.target.files?.length)setFiles(e.target.files);}} />
        </label>
      </section>
      <DateItem isProfile value={weddingDate ? moment(weddingDate, 'YYYY-MM-DD').toDate() : null}
        handleDateChange={(chosen: Date) => setAnniversary(moment(chosen).format('YYYY-MM-DD'))}>결혼기념일</DateItem>
      <p className="mb-4 text-center text-sm text-gray-600">두 사람의 홈에 함께 표시돼요.</p>
      {error && <p role="alert">{error}</p>}
      <div className="mt-auto space-y-3 pt-6"><ActionButton type="submit" disabled={!home || saving || (!files && !anniversary)} className="w-full">{saving ? '저장 중…' : firstSetup ? '시작하기' : '저장하기'}</ActionButton>
      {firstSetup && <ActionLink variant="quiet" className="w-full" href="/main">나중에</ActionLink>}</div>
    </form>
  </main>;
}
