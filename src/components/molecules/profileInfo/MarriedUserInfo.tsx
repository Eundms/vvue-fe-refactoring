'use client';
import {LetterBanner} from '../../../app/myvvue/letters/Entries';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { IoPencilOutline } from 'react-icons/io5';
import { cls } from 'utils/cls';
import defaultMainPage from '../../../assets/defaultMainImg.png';
import MainUserInfoWrapper from '@components/atoms/wrapper/MainUserInfoWrapper';
import { useSetAtom } from 'jotai';
import { getMarriedInfoApi } from 'apis/marriedApi';
import { getUserInfoApi } from 'apis/userApi';
import {
  marriedDateAtom,
  marriedIdAtom,
  myInfoAtom,
  spouseInfoAtom,
} from 'stores/marriedUserStore';
import {useAnniversary} from 'app/anniversary/anniversary';
import useSWR from 'swr';
import Image from '@components/atoms/image/StoredImage';
import { LoadingRegion, Skeleton } from '@components/atoms/loading/Skeleton';

export const MarriedUserInfo = () => {
  const [photo, setPhoto] = useState<HTMLImageElement>();
  const setMyInfo = useSetAtom(myInfoAtom);
  const setSpouseInfo = useSetAtom(spouseInfoAtom);
  const setMarriedId = useSetAtom(marriedIdAtom);
  const setMarriedDate = useSetAtom(marriedDateAtom);

  const myResult = useSWR('myInfo', () => getUserInfoApi());
  const marriedResult = useSWR('marriedInfo', () => getMarriedInfoApi());

  const event = useAnniversary(marriedResult.data?.data?.marriedDay, marriedResult.data?.data?.id);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (myResult.data?.data && marriedResult.data?.data) {
      const myInfo = myResult.data.data;
      const marriedInfo = marriedResult.data.data;

      if (
        marriedInfo &&
        myInfo &&
        marriedInfo.first &&
        marriedInfo.second &&
        myInfo?.id === marriedInfo?.first?.id
      ) {
        setMyInfo(marriedInfo?.first);
        setSpouseInfo(marriedInfo?.second);
      } else {
        setMyInfo(marriedInfo?.second);
        setSpouseInfo(marriedInfo?.first);
      }
      setMarriedId(marriedInfo?.id);
      setMarriedDate(marriedInfo?.marriedDay);

      setIsLoading(false);
    }
  }, [myResult, marriedResult]);

  if (isLoading && (myResult.error || marriedResult.error)) {
    return <p role="alert" className="p-6 text-center text-sm text-gray-600">홈 정보를 불러오지 못했어요.</p>;
  }

  let setMarriedImg: any = defaultMainPage;

  if (!isLoading) {
    setMarriedImg = marriedResult.data?.data?.picture?.url || defaultMainPage;
  }

  return (
    <div className={cls('w-full h-full justify-center items-center')}>
      {isLoading ? (
        <LoadingRegion label="홈을 불러오는 중" className="h-full [&>div]:h-full">
          <div className="relative h-full">
            <Skeleton className="absolute inset-0" />
            <div className="absolute inset-x-4 top-6 flex flex-col items-center gap-4">
              <Skeleton className="h-4 w-20 rounded-md bg-white/80" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-6 w-24 rounded-md bg-white/80" />
                <Skeleton className="h-10 w-10 rounded-full bg-white/80" />
                <Skeleton className="h-6 w-24 rounded-md bg-white/80" />
              </div>
              <Skeleton className="mt-5 h-11 w-44 rounded-2xl bg-white/80" />
            </div>
          </div>
        </LoadingRegion>
      ) : (
        <>
          <Image src={setMarriedImg} alt='부부 이미지' layout='fill' objectFit='cover' onLoad={e => setPhoto(e.currentTarget)} />
          <Link href="/home-photos" aria-label="홈 사진 크게 보기" className="absolute inset-0" />
          <MainUserInfoWrapper photo={photo} /><LetterBanner photo={photo} />
          {!!event.ids?.length && <Link href="/anniversary"
            className="absolute bottom-20 left-4 right-16 z-30 flex min-h-[44px] items-center justify-between rounded-2xl bg-white px-4 text-sm font-semibold text-navy-900 shadow-sm">
            작년 결혼기념일, 다시 볼까요?<span aria-hidden="true">›</span>
          </Link>}
          <Link
            href="/user/marry/info"
            aria-label="사진 · 결혼기념일 설정"
            title="사진 · 결혼기념일 설정"
            className="absolute bottom-20 right-3 z-30 flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy-600"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 text-gray-700">
              <IoPencilOutline size={15} aria-hidden="true" />
            </span>
          </Link>
        </>
      )}
    </div>
  );
};
