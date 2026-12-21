'use client';

import {useInfiniteQuery} from '@tanstack/react-query';
import InfiniteScroll from 'hooks/InfiniteScroll';
import {getAllNotificationApi} from 'apis/notificationApi';
import NotificationItem from '@components/atoms/item/NotificationItem';
import {ActionButton} from '@components/atoms/button/ActionButton';
import Loading from '@components/atoms/loading/Loading';

const firstPage = {nextCursor: -1, size: 15};

export default function NotificationInfo() {
  const {data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError, refetch} =
    useInfiniteQuery(['notifications'], ({pageParam = firstPage}) => getAllNotificationApi(pageParam), {
      getNextPageParam: page => page.hasNext
        ? {nextCursor: page.lastCursorId, size: firstPage.size} : undefined,
      retry: false,
      refetchOnMount: 'always',
    });

  // A reveal can arrive while an abandoned edit is still saved on this device.
  const items = data?.pages.flatMap(page => page.vvueNotificationResDtoList) ?? [];
  const revealed = new Set(items.filter(item => item.notificationType === 'TASTE_REVEALED')
    .map(item => item.data?.targetPath).filter(Boolean));

  return <main aria-label="내 알림" className="vvue-scroll h-full bg-gray-200">
    <div className="p-2">
      {isLoading && <Loading/>}
      {items.map(item => <NotificationItem key={item.id} notification={item}
        revealed={revealed.has(item.data?.targetPath)}/>)}
      {isError ? <div className="flex flex-col items-center gap-3 rounded-lg bg-white p-5">
        <p role="alert">알림을 불러오지 못했어요.</p>
        <ActionButton variant="secondary" onClick={() => void (hasNextPage ? fetchNextPage() : refetch())}>
          다시 시도
        </ActionButton>
      </div> : <>
        {!isLoading && !items.length && <p className="pt-12 text-center text-gray-600">알림 없음</p>}
        <InfiniteScroll fetchNextPage={fetchNextPage} hasNextPage={hasNextPage} isFetchingNextPage={isFetchingNextPage}/>
      </>}
    </div>
  </main>;
}
