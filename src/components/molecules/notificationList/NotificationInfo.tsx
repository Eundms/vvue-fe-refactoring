'use client';
import React, { useEffect } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import InfiniteScroll from 'hooks/InfiniteScroll';
import { cls } from 'utils/cls';
import Image from 'next/image';
import Link from 'next/link';
import FontSelector from '@components/atoms/fontSelector/FontSelector';
import { getAllNotificationApi, GetNotificationProps } from 'apis/notificationApi';
import NotificationItem from '@components/atoms/item/NotificationItem';
import Loading from '@components/atoms/loading/Loading';

interface pageParamsProps {
  nextCursor: number;
  size: number;
}

const NotificationInfo = () => {
  const pageSize = 15;

  let param: pageParamsProps = { nextCursor: -1, size: pageSize };

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, refetch } =
    useInfiniteQuery(['notifications'], ({ pageParam = param }) => fetchMoreNotification(pageParam), {
      getNextPageParam: (lastPage: any) => {
        if (!lastPage?.hasNext) return undefined;
        return { nextCursor: lastPage.lastCursorId, size: pageSize };
      },
    });

  useEffect(() => {
    param = { nextCursor: -1, size: pageSize };
    refetch();
  }, [refetch]);

  const fetchMoreNotification = async (pageParam: pageParamsProps) => {
    const data = await getAllNotificationApi(pageParam);
    return data;
  };

  return (
    <main aria-label="내 알림" className="vvue-scroll h-full bg-gray-200">
      <div className="p-2">
        {isLoading ? (
          <Loading/>
        ) : data?.pages?.some((page) => page?.vvueNotificationResDtoList?.length > 0) ? (
          <div>
            {data?.pages?.map((page) =>
              page?.vvueNotificationResDtoList.map((vvueNotification: GetNotificationProps) => (
                <div key={vvueNotification.id}>
                  <NotificationItem notification={vvueNotification} />
                </div>
              ))
            )}
          </div>
        ) : (
          <div className={cls('flex items-center justify-center pt-12')}>
            <div className={cls('text-center')}>
              <FontSelector variant="title">
                <div className={cls('text-gray-600 mt-2')}>알림 없음</div>
              </FontSelector>
            </div>
          </div>
        )}
        <InfiniteScroll
          fetchNextPage={fetchNextPage}
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
        />
      </div>
    </main>
  );
};

export default NotificationInfo;
