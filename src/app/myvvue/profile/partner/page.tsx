'use client';

import useSWR from 'swr';
import {IoBookOutline} from 'react-icons/io5';
import {ActionLink} from '@components/atoms/button/ActionButton';
import {LoadingRegion, Skeleton} from '@components/atoms/loading/Skeleton';
import ProfileDetail from '@components/molecules/profileInfo/ProfileDetail';
import {getMarriedInfoApi, getPartnerProfileApi} from 'apis/marriedApi';
import {getUserInfoApi} from 'apis/userApi';
import {usePaired} from 'context/CoupleGate';

export default function PartnerProfilePage() {
  const paired = usePaired();
  const {data: viewer, error: viewerError} = useSWR(paired ? 'myInfo' : null, getUserInfoApi);
  const {data: couple, error: coupleError} = useSWR(paired ? 'marriedInfo' : null, getMarriedInfoApi);
  const viewerId = viewer?.data?.id;
  const {first, second} = couple?.data ?? {};
  const summary = viewerId && first?.id === viewerId ? second
    : viewerId && second?.id === viewerId ? first : undefined;
  const {data: partner, error} = useSWR(
    paired && summary ? ['partnerProfile', viewerId, summary.id] : null, getPartnerProfileApi,
  );
  const profile = paired && summary ? partner ?? summary : undefined;
  const failed = paired && !profile && Boolean(viewerError || coupleError || (viewer && couple));
  const loading = paired && !profile && !failed;

  return <ProfileDetail profile={profile} photoAlt="상대방 프로필 사진" error={failed} loading={loading}
    status={!paired ? '상대방과 연결하면 프로필을 볼 수 있어요.'
      : failed ? '상대방 프로필을 불러오지 못했어요.' : '상대방 프로필을 불러오는 중이에요.'}>
    {summary && !partner && (error
      ? <p role="alert" className="text-sm text-gray-600">생일과 상태메시지를 불러오지 못했어요.</p>
      : <LoadingRegion label="생일과 상태메시지를 불러오는 중" className="w-full">
        <div className="space-y-4 rounded-xl bg-gray-50 p-4">
          <Skeleton className="h-7 w-28 rounded-md" />
          <Skeleton className="h-7 w-44 max-w-full rounded-md" />
        </div>
      </LoadingRegion>)}
    {partner && <ActionLink variant="secondary" className="w-full" href="/taste-note/partner" prefetch={false}>
      <IoBookOutline size={16} aria-hidden="true"/>{partner.nickname}의 취향 노트 보기
    </ActionLink>}
  </ProfileDetail>;
}
