'use client';

import useSWR from 'swr';
import ProfileDetail from '@components/molecules/profileInfo/ProfileDetail';
import {getMarriedInfoApi, getPartnerProfileApi} from 'apis/marriedApi';
import {getUserInfoApi} from 'apis/userApi';
import {usePaired} from 'context/CoupleGate';

export default function PartnerProfilePage() {
  const paired = usePaired();
  const {data: viewer} = useSWR(paired ? 'myInfo' : null, getUserInfoApi);
  const {data: couple} = useSWR(paired ? 'marriedInfo' : null, getMarriedInfoApi);
  const viewerId = viewer?.data?.id;
  const {first, second} = couple?.data ?? {};
  const summary = viewerId && first?.id === viewerId ? second
    : viewerId && second?.id === viewerId ? first : undefined;
  const {data: partner, error} = useSWR(
    paired && summary ? ['partnerProfile', viewerId, summary.id] : null, getPartnerProfileApi,
  );
  const profile = paired && summary ? partner ?? summary : undefined;
  const failed = paired && Boolean(viewer && couple && !summary);

  return <ProfileDetail profile={profile} photoAlt="상대방 프로필 사진" error={failed}
    status={!paired ? '상대방과 연결하면 프로필을 볼 수 있어요.'
      : failed ? '상대방 프로필을 불러오지 못했어요.' : '상대방 프로필을 불러오는 중이에요.'}>
    {summary && !partner && <p role={error ? 'alert' : 'status'} className="text-sm text-gray-600">
      {error ? '생일과 상태메시지를 불러오지 못했어요.' : '생일과 상태메시지를 불러오는 중이에요.'}
    </p>}
  </ProfileDetail>;
}
