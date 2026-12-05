'use client';

import useSWR from 'swr';
import ProfileDetail from '@components/molecules/profileInfo/ProfileDetail';
import {getMarriedInfoApi} from 'apis/marriedApi';
import {getUserInfoApi} from 'apis/userApi';
import {usePaired} from 'context/CoupleGate';

export default function PartnerProfilePage() {
  const paired = usePaired();
  const {data: viewer, error: viewerError} = useSWR(paired ? 'myInfo' : null, getUserInfoApi);
  const {data: couple, error: coupleError} = useSWR(paired ? 'marriedInfo' : null, getMarriedInfoApi);
  const {first, second} = couple?.data ?? {};
  const viewerId = viewer?.data.id;
  const partner = paired && viewerId !== undefined
    ? viewerId === first?.id ? second : viewerId === second?.id ? first : undefined
    : undefined;
  const error = Boolean(viewerError || coupleError);
  const loading = paired && !error && (!viewer || !couple);

  return <ProfileDetail profile={partner} photoAlt="상대방 프로필 사진" error={error}
    status={loading ? '상대방 프로필을 불러오는 중이에요.'
      : paired ? '상대방 프로필을 불러오지 못했어요.' : '상대방과 연결하면 프로필을 볼 수 있어요.'} />;
}
