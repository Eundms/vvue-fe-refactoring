import ProfileImages from '@components/molecules/profileInfo/ProfileImages';
import ProfileInfoText from '@components/molecules/profileInfo/ProfileInfoText';
import { getMarriedInfoApi } from 'apis/marriedApi';
import { getUserInfoApi } from 'apis/userApi';
import React from 'react';
import useSWR from 'swr';
import { cls } from 'utils/cls';

import { usePaired } from 'context/CoupleGate';

const ProfileInfo = () => {
  const {data: myResult} = useSWR('myInfo', getUserInfoApi);
  const paired = usePaired();
  const {data: marriedResult} = useSWR(paired ? 'marriedInfo' : null, getMarriedInfoApi);
  const me = myResult?.data;
  const relationship = marriedResult?.data;
  const spouse = me && relationship
    ? me.id === relationship.first?.id ? relationship.second : relationship.first
    : undefined;

  return (
    <div className={cls('w-full p-8 grid grid-cols-3 gap-2 z-10')}>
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
