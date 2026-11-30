import DevicePushToggle from '@components/DevicePushToggle';
import NotificationInfo from '@components/molecules/notificationList/NotificationInfo';
import React from 'react';
import { cls } from 'utils/cls';

const Notification = () => {
  return (
    <div className={cls('h-screen')}>
      <DevicePushToggle />
      <NotificationInfo />
    </div>
  );
};

export default Notification;
