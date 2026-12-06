'use client';
import MemoryLetter, {type Letter} from '@components/memory/MemoryLetter';
import {IoLockClosedOutline} from 'react-icons/io5';
import React, { useEffect,useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import InfiniteScroll from 'hooks/InfiniteScroll';
import { cls } from 'utils/cls';
import Image from '@components/atoms/image/StoredImage';
import Link from 'next/link';
import LogoGray from '../../../assets/LogoGray.png';
import { getAllMemoryApi, GetAllMemoryProps } from 'apis/memoryApi';
import FontSelector from '@components/atoms/fontSelector/FontSelector';
import { LoadingRegion, Skeleton } from '@components/atoms/loading/Skeleton';

interface pageParamsProps {
  nextCursor: number;
  size: number;
}

const MemoryAlbum = () => {
  const [letter,setLetter]=useState<Letter>();
  const pageSize = 12;

  let param: pageParamsProps = { nextCursor: -1, size: pageSize };

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, refetch } =
    useInfiniteQuery(['memories'], ({ pageParam = param }) => fetchMoreMemories(pageParam), {
      getNextPageParam: (lastPage: any) => {
        if (!lastPage?.hasNext) return undefined;
        return { nextCursor: lastPage.lastCursorId, size: pageSize };
      },
    });

  useEffect(() => {
    param = { nextCursor: -1, size: pageSize };
    refetch();
  }, [refetch]);

  const fetchMoreMemories = async (pageParam: pageParamsProps) => {
    const data = await getAllMemoryApi(pageParam);
    return data;
  };

  return (
    <div className={cls('vvue-scroll h-full')}>
      {letter && <MemoryLetter letter={letter} close={()=>setLetter(undefined)}/>}
      {isLoading ? (
        <LoadingRegion label="앨범을 불러오는 중">
          <div className="grid grid-cols-3 gap-px">
            {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="aspect-square w-full" />)}
          </div>
        </LoadingRegion>
      ) : data?.pages?.some((page) => page?.allMemories?.length > 0) ? (
        <div className={cls('grid grid-cols-3 ')}>
          {data?.pages?.map((page) =>
            page?.allMemories?.map((memory: GetAllMemoryProps) => memory.letterSender ? (
              <button key={memory.scheduleMemoryId} aria-label={memory.scheduleName+' 잠긴 추억 열기'}
                className="grid aspect-square place-items-center overflow-hidden bg-slate-500 text-white"
                style={memory.previewPalette ? {backgroundImage:'linear-gradient(135deg,'+
                  (memory.previewPalette.match(/.{6}/g) ?? []).map(c=>'#'+c).join(',')+')'} : undefined}
                onClick={()=>setLetter({id:memory.scheduleMemoryId,title:memory.scheduleName,date:memory.scheduleDate,sender:memory.letterSender!})}>
                <IoLockClosedOutline size={26} className="drop-shadow-md"/>
              </button>) : (
              <Link href={`/memory/${memory.scheduleMemoryId}`} key={memory.scheduleMemoryId}>
                {memory.pictureUrl ? <div className={cls('aspect-w-1 aspect-h-1')}>
                  <Image
                    src={memory.pictureUrl}
                    alt={memory.scheduleName}
                    className={cls('object-cover w-full h-full')}
                    width={500}
                    height={500}
                    
                  />
                </div> : <div className="flex aspect-square flex-col justify-center gap-1 overflow-hidden rounded-lg bg-slate-50 p-2 text-sm">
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
      <InfiniteScroll
        fetchNextPage={fetchNextPage}
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
      />
    </div>
  );
};

export default MemoryAlbum;
