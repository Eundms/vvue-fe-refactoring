'use client';
import MemoryLetter, {type Letter} from '@components/memory/MemoryLetter';
import {IoLockClosedOutline} from 'react-icons/io5';
import React, { useCallback, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import InfiniteScroll from 'hooks/InfiniteScroll';
import { cls } from 'utils/cls';
import Image from '@components/atoms/image/StoredImage';
import Link from 'next/link';
import LogoGray from '../../../assets/LogoGray.png';
import { getAllMemoryApi, GetAllMemoryProps } from 'apis/memoryApi';
import FontSelector from '@components/atoms/fontSelector/FontSelector';
import { LoadingRegion, Skeleton } from '@components/atoms/loading/Skeleton';

function AlbumPhoto({ src, title }: { src: string; title: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const fail = useCallback(() => setState('error'), []);
  if (state === 'error') return (
    <span className="absolute inset-0 grid content-center gap-1 bg-gray-50 p-2">
      <strong className="line-clamp-2 text-sm">{title}</strong>
      <small className="text-gray-700">사진을 불러오지 못했어요</small>
    </span>
  );
  return <>
    {state === 'loading' && <Skeleton className="absolute inset-0" />}
    <Image src={src} alt={title} fill sizes="(max-width: 600px) 33vw, 200px"
      className={cls('object-cover object-center', state === 'ready' ? 'opacity-100' : 'opacity-0')}
      onLoad={() => setState('ready')} onError={fail} onDownloadError={fail} />
  </>;
}

function AlbumSkeleton({ count }: { count: number }) {
  return <LoadingRegion label="앨범을 불러오는 중">
    <div className="grid grid-cols-3 gap-px">
      {Array.from({ length: count }, (_, index) => <Skeleton key={index} className="aspect-square w-full" />)}
    </div>
  </LoadingRegion>;
}

interface AlbumCursor {
  nextCursor: number;
  cursorDate?: string;
  size: number;
}

const MemoryAlbum = () => {
  const [letter,setLetter]=useState<Letter>();
  const pageSize = 12;

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery(['memories'], ({pageParam = {nextCursor:-1,size:pageSize}}) =>
      getAllMemoryApi(pageParam as AlbumCursor), {
      getNextPageParam: page => page?.hasNext ? {
        nextCursor: page.lastCursorId,
        cursorDate: page.allMemories[page.allMemories.length - 1].scheduleDate,
        size:pageSize,
      } : undefined,
      refetchOnMount:'always',
    });

  return (
    <div className={cls('vvue-scroll h-full')}>
      {letter && <MemoryLetter letter={letter} close={()=>setLetter(undefined)}/>}
      {isLoading ? (
        <AlbumSkeleton count={6} />
      ) : data?.pages?.some((page) => page?.allMemories?.length > 0) ? (
        <div className={cls('grid grid-cols-3 gap-px ')}>
          {data?.pages?.map((page) =>
            page?.allMemories?.map((memory: GetAllMemoryProps) => memory.letterSender ? (
              <button key={memory.scheduleMemoryId} aria-label={memory.scheduleName+' 잠긴 추억 열기'}
                className="grid w-full aspect-square place-items-center overflow-hidden bg-slate-500 text-white"
                style={memory.previewPalette ? {backgroundImage:'linear-gradient(135deg,'+
                  (memory.previewPalette.match(/.{6}/g) ?? []).map(c=>'#'+c).join(',')+')'} : undefined}
                onClick={()=>setLetter({id:memory.scheduleMemoryId,title:memory.scheduleName,date:memory.scheduleDate,sender:memory.letterSender!})}>
                <IoLockClosedOutline size={26} className="drop-shadow-md"/>
              </button>) : (
              <Link href={`/memory/${memory.scheduleMemoryId}`} aria-label={memory.pictureUrl ? memory.scheduleName : undefined} key={memory.scheduleMemoryId}
                className="relative block aspect-square w-full overflow-hidden bg-slate-50">
                {memory.pictureUrl ? <AlbumPhoto key={memory.pictureUrl} src={memory.pictureUrl} title={memory.scheduleName} />
                  : <div className="absolute inset-0 flex flex-col justify-center gap-1 overflow-hidden p-2 text-sm">
                  <time className="text-xs text-gray-600">{memory.scheduleDate}</time>
                  <strong className="line-clamp-2">{memory.scheduleName}</strong>
                  {memory.note && <p className="line-clamp-2 text-gray-700">{memory.note}</p>}
                </div>}
              </Link>
            ))
          )}
        </div>
      ) : (
          <div className={cls('w-full absolute top-1/2 transform -translate-y-1/2 flex justify-center items-center text-center')}>
          <div className={cls('text-center')}>
            <Image src={LogoGray} alt='회색 로고' width={120} />
            <FontSelector variant="title">
              <div className={cls('text-gray-600 mt-2')}>추억 없음</div>
            </FontSelector>
          </div>
        </div>
      )}
      {isFetchingNextPage && <AlbumSkeleton count={3} />}
      <InfiniteScroll
        fetchNextPage={fetchNextPage}
        hasNextPage={hasNextPage && !isFetchingNextPage}
        isFetchingNextPage={isFetchingNextPage}
      />
    </div>
  );
};

export default MemoryAlbum;
