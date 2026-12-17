import ProfileImages from '@components/molecules/profileInfo/ProfileImages';
import ProfileInfoText from '@components/molecules/profileInfo/ProfileInfoText';
import { getMarriedInfoApi } from 'apis/marriedApi';
import { getUserInfoApi } from 'apis/userApi';
import React from 'react';
import useSWR from 'swr';
import { cls } from 'utils/cls';
import { LoadingRegion, Skeleton } from '@components/atoms/loading/Skeleton';

import { usePaired } from 'context/CoupleGate';

const ProfileInfo = () => {
  const {data: myResult, isLoading, error} = useSWR('myInfo', getUserInfoApi);
  const paired = usePaired();
  const {data: marriedResult} = useSWR(paired ? 'marriedInfo' : null, getMarriedInfoApi);
  const me = myResult?.data;
  const relationship = marriedResult?.data;
  const spouse = me && relationship
    ? me.id === relationship.first?.id ? relationship.second : relationship.first
    : undefined;

  if (!me && isLoading) return <LoadingRegion label="내 프로필을 불러오는 중">
    <div className="grid w-full grid-cols-3 gap-2 px-8 py-6">
      <div className="relative mx-auto w-fit">
        <Skeleton className="h-28 w-28 rounded-full" />
        {paired && <Skeleton className="absolute -bottom-2 -right-4 h-12 w-12 rounded-full border-2 border-white" />}
      </div>
      <div className="col-span-2 my-auto space-y-2 pl-4">
        <Skeleton className="h-4 w-24 max-w-full rounded-md" />
        <Skeleton className="h-3 w-36 max-w-full rounded-md" />
        <Skeleton className="h-3 w-20 max-w-full rounded-md" />
      </div>
    </div>
  </LoadingRegion>;
  if (!me && error) return <p role="alert" className="grid min-h-[160px] place-items-center px-8 py-6 text-sm text-gray-600">내 프로필을 불러오지 못했어요.</p>;

  return (
    <div className={cls('w-full px-8 py-6 grid grid-cols-3 gap-2 z-10')}>
      <div className={cls('content-center justify-center flex')}>
        <ProfileImages imgUrl1={me?.picture?.url} imgUrl2={spouse?.picture?.url} showPartner={paired} />
      </div>
      <div className={cls('col-span-2 content-center justify-center flex my-auto')}>
        <ProfileInfoText nickname={me?.nickname || ''} birthday={me?.birthday || ''} statusMessage={me?.statusMessage || ''} email={me?.email || ''} />
      </div>
    </div>
  );
};

export default ProfileInfo;
