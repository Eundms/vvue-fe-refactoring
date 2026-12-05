import {useEffect, useState} from 'react';
import {formatNotificationTime} from 'utils/notificationTime';

export default function useTimeStamp(timestamp: string | number) {
  const [label, setLabel] = useState('');
  useEffect(() => {
    const refresh = () => setLabel(formatNotificationTime(timestamp, Date.now()));
    refresh();
    const timer = window.setInterval(refresh, 60000);
    return () => window.clearInterval(timer);
  }, [timestamp]);
  return label;
}
