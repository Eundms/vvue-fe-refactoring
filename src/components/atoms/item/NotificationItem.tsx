import Link from 'next/link';
import React, {useEffect, useState} from 'react';
import {clearDraft, draftLabel} from 'apis/tasteApi';
import {IoPencilOutline} from 'react-icons/io5';
import {GetNotificationProps, readNotification} from 'apis/notificationApi';
import Logo from '../../../assets/LogoOnly.png';
import Image from 'next/image';
import useTimeStamp from 'hooks/useTimeStamp';
import FontSelector from '../fontSelector/FontSelector';

interface NotificationItemProps {
  notification: GetNotificationProps;
  revealed?: boolean;
}

const NotificationItem = ({ notification, revealed }: NotificationItemProps) => {
  const target = notification.data?.targetPath;
  const date = notification.data?.scheduleDate ?? notification.content.body.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
  const href = target && /^\/(?:(?:d-day|memory|myvvue\/letters|taste-note\/question)\/\d+|calendar\?date=\d{4}-\d{2}-\d{2})$/.test(target)
    ? target : date ? '/calendar?date='+encodeURIComponent(date) : '/calendar';

  const roundId = ['TASTE','TASTE_REVEALED'].includes(notification.notificationType)
    ? Number(href.match(/^\/taste-note\/question\/(\d+)$/)?.[1]) : 0;
  const [resume, setResume] = useState('');
  useEffect(() => {
    if (roundId && revealed) clearDraft(notification.receiverId, roundId);
    setResume(roundId && !revealed ? draftLabel(notification.receiverId, roundId) : '');
  }, [roundId, notification.receiverId, revealed]);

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
          <FontSelector variant="body">{notification.content.body}</FontSelector>
        </div>
        <div className="mt-1 text-gray-600">
          {resume && !revealed ? <span className="inline-flex items-center gap-1 text-sm font-semibold text-navy-700">
            <IoPencilOutline size={14} aria-hidden="true"/>{resume}
          </span> : <FontSelector variant="caption">{elapsed}</FontSelector>}
        </div>
      </div>
    </Link>
  );
};

export default NotificationItem;
