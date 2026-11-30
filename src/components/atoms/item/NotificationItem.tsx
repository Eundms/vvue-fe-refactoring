import Link from 'next/link';
import React from 'react';
import {GetNotificationProps, readNotification} from 'apis/notificationApi';
import { cls } from 'utils/cls';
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

  return (
    <Link href={href} onClick={()=>{if(!notification.isRead) void readNotification(notification.id).catch(()=>{});}} className={cls('bg-white mb-2 rounded-lg px-4 py-3 grid grid-cols-12')}>
      <div className={cls('col-span-1')}>
        {!notification.isRead && (
          <div className={cls('flex items-center h-full')}>
            <div className={cls('rounded-full w-2 h-2 bg-navy-500')} />
          </div>
        )}
      </div>
      <div
        className={cls(
          'col-span-2',
          (notification.notificationType === 'BIRTH' || 'MARRIED') && 'rounded-full'
        )}
      >
        <Image
          src={notification.content.image ? notification.content.image : Logo}
          alt='Notification Image'
          width={50}
          height={50}
          
        />
      </div>
      <div className={cls('col-span-7 ml-2')}>
        <div className={cls('flex items-center h-full')}>
          <FontSelector fontInfo='pretendard-regular-base'>
            {notification.content.body}
          </FontSelector>
        </div>
      </div>
      <div className={cls('col-span-2 flex justify-end')}>
        <div className={cls('text-gray-600')}>
          <FontSelector fontInfo='pretendard-ExtraLight-sm'>
            {useTimeStamp(notification.createdAt)}
          </FontSelector>
        </div>
      </div>
    </Link>
  );
};

export default NotificationItem;
