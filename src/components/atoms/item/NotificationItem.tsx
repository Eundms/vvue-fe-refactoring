import Link from 'next/link';
import React from 'react';
import {GetNotificationProps, readNotification} from 'apis/notificationApi';
import Logo from '../../../assets/LogoOnly.png';
import Image from 'next/image';
import useTimeStamp from 'hooks/useTimeStamp';
import FontSelector from '../fontSelector/FontSelector';

interface NotificationItemProps {
  notification: GetNotificationProps;
}

const NotificationItem = ({ notification }: NotificationItemProps) => {
  const target = notification.data?.targetPath;
  const date = notification.data?.scheduleDate ?? notification.content.body.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
  const href = target && /^\/(?:(?:d-day|memory)\/\d+|calendar\?date=\d{4}-\d{2}-\d{2})$/.test(target)
    ? target : date ? '/calendar?date='+encodeURIComponent(date) : '/calendar';

  const elapsed = useTimeStamp(notification.createdAt);
  return (
    <Link href={href} onClick={()=>{if(!notification.isRead) void readNotification(notification.id).catch(()=>{});}}
      className="mb-2 flex items-start gap-3 rounded-lg bg-white px-4 py-3">
      <span className="relative mt-0.5 shrink-0 pl-3">
        <Image src={notification.content.image || Logo} alt="" width={32} height={32}
          className="h-8 w-8 rounded-full object-cover" />
        {!notification.isRead && <span className="absolute left-0 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-navy-500">
          <span className="sr-only">읽지 않음</span>
        </span>}
      </span>
      <div className="min-w-0 flex-1">
        <div className="break-keep [overflow-wrap:anywhere]">
          <FontSelector fontInfo="pretendard-regular-base">{notification.content.body}</FontSelector>
        </div>
        <div className="mt-1 text-gray-600">
          <FontSelector fontInfo="pretendard-ExtraLight-sm">{elapsed}</FontSelector>
        </div>
      </div>
    </Link>
  );
};

export default NotificationItem;
