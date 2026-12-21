'use client';

import {ActionLink} from '@components/atoms/button/ActionButton';
import ActionIconButton from '@components/atoms/button/ActionIconButton';
import {IoBookOutline} from 'react-icons/io5';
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
    photoAction={<ActionIconButton compact action="pencil" label="프로필 수정" href="/myvvue/profile/edit" />}
    status={error ? '내 프로필을 불러오지 못했어요.' : '내 프로필을 불러오는 중이에요.'}>
    {paired && <ActionLink href="/taste-note/me" variant="secondary" className="w-full" prefetch={false}>
      <IoBookOutline size={16} aria-hidden="true"/>내 취향 노트 보기
    </ActionLink>}
    {editing && profile && <ProfileFactSheet field={editing} value={profile[editing] ?? ''}
      close={()=>setEditing(null)} refresh={async () => {await refresh(); void mutate('marriedInfo');}} />}
  </ProfileDetail>;
}
