'use client';

import {ActionLink} from '@components/atoms/button/ActionButton';
import useSWR from 'swr';
import ProfileDetail from '@components/molecules/profileInfo/ProfileDetail';
import {getUserInfoApi} from 'apis/userApi';

export default function MyProfilePage() {
  const {data, error, isLoading} = useSWR('myInfo', getUserInfoApi);
  const profile = data?.data;

  return <ProfileDetail profile={profile} photoAlt="내 프로필 사진" error={Boolean(error)} loading={isLoading && !error}
    status={error ? '내 프로필을 불러오지 못했어요.' : '내 프로필을 불러오는 중이에요.'}>
    <ActionLink href="/myvvue/profile/edit" variant="secondary">
      프로필 수정
    </ActionLink>
  </ProfileDetail>;
}
