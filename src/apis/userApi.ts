import axios from 'apis';
import { type } from 'os';
import { PictureProps } from './memoryApi';

const apiUrl = '/users';

export interface UserProps {
  id: number;
  nickname: string;
  email: string;
  birthday: string | null;
  statusMessage: string | null;
  picture: {
    id: number;
    url: string;
  } | null;
}

export type GenderType = 'MALE' | 'FEMALE';
export interface ModifyUserProps {
  birthday: string;
  gender: GenderType;
  statusMessage: string;
  nickname: string;
  pictureId?: number;
}

export interface AuthStatusProps {
  authenticated: boolean;
}

export const getUserInfoApi = async () => {
  const res = await axios.get<UserProps>(`${apiUrl}`);
  return res;
};

export const modifyUserInfoApi = async (props: Partial<ModifyUserProps>) => {
  const res = await axios.put<UserProps>(apiUrl, props);
  // The shared interceptor also resolves transport failures without an HTTP status.
  if (!(res.status >= 200 && res.status < 300)) throw new Error('Profile update failed');
  return res;
};

export const deleteUserApi = async () => {
  const res = await axios.delete(`${apiUrl}`);
  console.log(res.data);

  return res;
};

export const getUserStatusApi = async () => {
  const res = await axios.get<AuthStatusProps>(`${apiUrl}/user-info-updated`);
  console.log('결과', res.data);
  // if (res.status === 200) return res.data;
  return res;
};
