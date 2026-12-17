'use client';

import {useEffect, useRef, useState} from 'react';
import useSWR from 'swr';
import api from 'apis';
import StoredImage from '@components/atoms/image/StoredImage';
import defaultHome from 'assets/defaultMainImg.png';
import Loading from '@components/atoms/loading/Loading';

type Photo = {url: string; startedAt: string | null; endedAt: string | null};
const date = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
});

function period(photo: Photo) {
  const start = photo.startedAt && date.format(new Date(photo.startedAt)).replaceAll('-', '.');
  if (!photo.endedAt) return start ? start + '부터' : '';
  const endTime = Date.parse(photo.endedAt);
  const last = Math.max(photo.startedAt ? Date.parse(photo.startedAt) : 0, endTime - 1);
  const end = date.format(last).replaceAll('-', '.');
  if (!start) return end + '까지';
  if (start === end) return start;
  return start + ' — ' + (start.slice(0,4) === end.slice(0,4) ? end.slice(5) : end);
}

function TimelinePhoto({photo, index}: {photo: Photo; index: number}) {
  const figure = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(index === 0);
  useEffect(() => {
    if (visible || !figure.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setVisible(true);
    }, {rootMargin: '500px'});
    observer.observe(figure.current);
    return () => observer.disconnect();
  }, [visible]);
  const current = !photo.endedAt;
  return <figure ref={figure}>
    <div className="overflow-hidden rounded-2xl bg-stone-100" style={{minHeight: visible ? undefined : '40vh'}}>
      {visible && <StoredImage src={photo.url} alt={current ? '현재 홈 사진' : '이전 홈 사진'}
        width={800} height={900} unoptimized className="block h-auto max-h-[75dvh] w-full object-contain" />}
    </div>
    <figcaption className="relative flex min-h-[56px] items-start gap-2 pl-2 pt-3 text-sm text-slate-800 before:absolute before:bottom-0 before:left-[13px] before:top-5 before:w-px before:bg-stone-300">
      <span aria-hidden className={'relative mt-1 h-3 w-3 rounded-full ' + (current ? 'bg-navy-500' : 'bg-stone-300')} />
      {current && <strong className="text-navy-600">현재</strong>}{period(photo)}
    </figcaption>
  </figure>;
}

export default function HomePhotos() {
  const {data, error, mutate} = useSWR('home-photo-history', async () => {
    const response = await api.get<Photo[]>('/married/home/photos');
    if (response.status !== 200) throw new Error('home photos');
    return response.data;
  });
  if (error) return <button className="m-4" onClick={() => void mutate()}>홈 사진 다시 불러오기</button>;
  if (!data) return <Loading />;
  return <main className="h-full overflow-y-auto bg-[#fbf8f5] px-3 pb-6 pt-2">
    {data.length ? data.map((photo, i) => <TimelinePhoto key={photo.url + ':' + photo.endedAt} photo={photo} index={i} />)
      : <><StoredImage src={defaultHome} alt="기본 홈 사진" className="h-auto w-full rounded-2xl" /><p className="my-4 text-center text-sm text-gray-600">아직 설정한 홈 사진이 없어요.</p></>}
  </main>;
}
