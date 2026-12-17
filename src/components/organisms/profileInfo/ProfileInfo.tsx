import ProfileImages from '@components/molecules/profileInfo/ProfileImages';
import ProfileInfoText from '@components/molecules/profileInfo/ProfileInfoText';
import { getMarriedInfoApi } from 'apis/marriedApi';
import { getUserInfoApi } from 'apis/userApi';
import React from 'react';
import useSWR from 'swr';
import { MailboxEntry } from '../../../app/myvvue/letters/Entries';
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

  const row = "flex min-h-[72px] items-center gap-3 px-4 py-2";

  if (!me && isLoading) return <LoadingRegion label="내 프로필을 불러오는 중">
    <div className={row}>
      <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
      {paired && <Skeleton className="h-11 w-11 -ml-3 shrink-0 rounded-full" />}
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-4 w-20 max-w-full rounded-md" />
        <Skeleton className="h-3 w-28 max-w-full rounded-md" />
      </div>
    </div>
  </LoadingRegion>;
  if (!me && error) return <p role="alert" className="grid min-h-[72px] place-items-center px-4 text-sm text-gray-600">내 프로필을 불러오지 못했어요.</p>;

  return (
    <div className={row}>
      <ProfileImages imgUrl1={me?.picture?.url} imgUrl2={spouse?.picture?.url} showPartner={paired} />
      <ProfileInfoText nickname={me?.nickname} email={me?.email} statusMessage={me?.statusMessage} />
      <MailboxEntry />
    </div>
  );
};

export default ProfileInfo;
