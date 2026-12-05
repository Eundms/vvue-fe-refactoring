import axios, { query } from 'apis';
import type {UserProps} from './userApi';
import { PictureProps } from './memoryApi';

const apiUrl = '/married';

export interface profileInfoProps {
  id: number;
  marriedDay: string;
  homeDayName?: string;
  homeDayDate?: string;
  picture: PictureProps;
  first: userInfoProps;
  second: userInfoProps;
}

export interface userInfoProps {
  email: string;
  id: number;
  nickname: string;
  picture: {
    id: number;
    url: string;
  };
}

export interface ModifyMarriedInfoProps {
  marriedDay?: string;
  pictureId?: number;
}
// user의 부부 정보 가져오기
export const getMarriedInfoApi = async () => {
  const res = await axios.get<profileInfoProps>(`${apiUrl}/info`);
  return res;
};

export const modifyMarriedInfoApi = async (props: ModifyMarriedInfoProps) => {
  const res = await axios.put<ModifyMarriedInfoProps>(`${apiUrl}/info`, props);
  return res;
};

type PartnerProfile = Pick<UserProps, 'nickname' | 'picture' | 'birthday' | 'statusMessage'>;

export async function getPartnerProfileApi() {
  const response = await axios.get<PartnerProfile>(`${apiUrl}/partner-profile`);
  if (response.status !== 200) throw new Error('상대방 프로필을 불러오지 못했어요.');
  return response.data;
}
