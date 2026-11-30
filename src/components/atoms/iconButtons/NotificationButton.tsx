import Link from 'next/link';
import { IoNotificationsOutline } from 'react-icons/io5';

export const NotificationButton = () => (
  <Link href="/notification" aria-label="내 알림" className="inline-flex h-11 w-11 items-center justify-center text-gray-900">
    <IoNotificationsOutline size={20} aria-hidden="true" />
  </Link>
);
