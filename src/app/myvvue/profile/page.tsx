'use client';

import {ActionLink} from '@components/atoms/button/ActionButton';
import {IoBookOutline, IoPencilOutline} from 'react-icons/io5';
import {usePaired} from 'context/CoupleGate';
import {useState} from 'react';
import useSWR, {useSWRConfig} from 'swr';
import ProfileDetail, {type EditableFact} from '@components/molecules/profileInfo/ProfileDetail';
import ProfileFactSheet from '@components/molecules/profileInfo/ProfileFactSheet';
import {getUserInfoApi} from 'apis/userApi';

export default function MyProfilePage() {
  const paired = usePaired();
  const {data, error, isLoading, mutate:refresh} = useSWR('myInfo', getUserInfoApi);
  const {mutate} = useSWRConfig();
  const [editing, setEditing] = useState<EditableFact | null>(null);
  const profile = data?.data;

  return <ProfileDetail profile={profile} onEdit={setEditing} photoAlt="내 프로필 사진" error={Boolean(error)} loading={isLoading && !error}
    status={error ? '내 프로필을 불러오지 못했어요.' : '내 프로필을 불러오는 중이에요.'}>
    <div className="flex w-full flex-wrap gap-2">
      <ActionLink href="/myvvue/profile/edit" variant="secondary" className="min-w-max flex-1">
        <IoPencilOutline size={16} aria-hidden="true"/>프로필 수정
      </ActionLink>
      {paired && <ActionLink href="/taste-note/me" variant="secondary" className="min-w-max flex-1" prefetch={false}>
        <IoBookOutline size={16} aria-hidden="true"/>내 취향 노트 보기
      </ActionLink>}
    </div>
    {editing && profile && <ProfileFactSheet field={editing} value={profile[editing] ?? ''}
      close={()=>setEditing(null)} refresh={async () => {await refresh(); void mutate('marriedInfo');}} />}
  </ProfileDetail>;
}
