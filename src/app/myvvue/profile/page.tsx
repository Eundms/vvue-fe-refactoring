'use client';

import {ActionLink} from '@components/atoms/button/ActionButton';
import useSWR from 'swr';
import ProfileDetail from '@components/molecules/profileInfo/ProfileDetail';
import {getUserInfoApi} from 'apis/userApi';

export default function MyProfilePage() {
  const {data, error} = useSWR('myInfo', getUserInfoApi);
  const profile = data?.data;

  return <ProfileDetail profile={profile} photoAlt="내 프로필 사진" error={Boolean(error)}
    status={error ? '내 프로필을 불러오지 못했어요.' : '내 프로필을 불러오는 중이에요.'}>
    {profile && <dl className="w-full divide-y divide-gray-100 rounded-xl bg-gray-50 px-4 text-left">
      <div className="py-3"><dt className="text-sm text-gray-600">생일</dt>
        <dd>{profile.birthday ? <time dateTime={profile.birthday}>{profile.birthday.replaceAll('-', '. ')}</time> : '아직 등록하지 않았어요'}</dd></div>
      <div className="py-3"><dt className="text-sm text-gray-600">한 줄 상태메시지</dt>
        <dd className="break-words">{profile.statusMessage || '아직 작성하지 않았어요'}</dd></div>
    </dl>}
    <ActionLink href="/myvvue/profile/edit" variant="secondary">
      프로필 수정
    </ActionLink>
  </ProfileDetail>;
}
