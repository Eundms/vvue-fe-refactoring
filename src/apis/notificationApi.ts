import axios, { query } from 'apis';
import { queryFilter } from 'utils/queryFilter';

const apiUrl = '/notify';

export interface GetNotificationProps {
  id: number;
  notificationType: string;
  content: GetNotificationContentProps;
  data?: GetNotificationDataProps | null;
  isRead: boolean;
  receiverId: number;
  createdAt: string;
}

export interface GetNotificationContentProps {
  title: string;
  body: string;
  image: string;
}

export interface GetNotificationDataProps {
  scheduleDate?: string;
  targetPath?: string;
}

interface NotificationPage {
  vvueNotificationResDtoList: GetNotificationProps[];
  lastCursorId: number;
  hasNext: boolean;
}


// 알림 목록 조회
export const getAllNotificationApi = async (query?: query) => {
  const res = await axios.get<NotificationPage>(apiUrl, {
    params: {
      ...queryFilter(query),
    },
  });
  if (res.status !== 200 || !Array.isArray(res.data?.vvueNotificationResDtoList)) {
    throw new Error('알림을 불러오지 못했어요.');
  }
  return res.data;
};

// 안 읽은 알림 존재 여부 조회
export const getIsUnReadNotificationApi = async () => {
  const res = await axios.get(`${apiUrl}/not-read`);
  return res.data;
};

// 안 읽은 알림 한번에 다 읽음 처리
export const updateReadNotificatoinapi = async () => {
  const res = await axios.get(`${apiUrl}/all-read`);
  return res;
};

export const readNotification = (id: number) => axios.get(`/notify/read/${id}`);
