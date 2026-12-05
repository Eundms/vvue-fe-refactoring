import {disableDevicePush} from 'utils/devicePush';
import FontSelector from '@components/atoms/fontSelector/FontSelector';
import { signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import React from 'react';
import { IoLogOutOutline } from 'react-icons/io5';

interface IProfileInfoText {
  nickname: string | undefined;
  statusMessage: string;
  birthday: string | undefined;
  email: string | undefined;
}

const ProfileInfoText = ({ nickname, birthday, statusMessage, email }: IProfileInfoText) => {
  const router = useRouter();
  return (
    <div>
      <div className='flex gap-2'>
        <FontSelector fontInfo='jua-regular-4xl'>{nickname}</FontSelector>
        <button
          onClick={async () => {
            if (typeof window !== 'undefined') {
              await disableDevicePush().catch(() => {});
              for (const key of ['vvue.pendingInvite','vvue.pendingInviteUntil']) localStorage.removeItem(key);
              sessionStorage.removeItem('vvue.pendingInvite');
              localStorage.removeItem('accessToken');
              localStorage.removeItem('refreshToken');
              window.dispatchEvent(new Event('storage'));
              await signOut({ redirect: false });
              const issuer = location.origin + '/identity/realms/vvue';
              const params = new URLSearchParams({ client_id: 'vvue-web', post_logout_redirect_uri: location.origin + '/auth' });
              location.assign(issuer + '/protocol/openid-connect/logout?' + params);
            }
          }}
        >
          <IoLogOutOutline />
        </button>
      </div>
      <div>
        <FontSelector fontInfo='pretendard-thin-sm'>{email}</FontSelector>
        {birthday && <p className="text-sm">생일 {birthday.replaceAll('-', '. ')}</p>}
        {statusMessage && <p className="break-words text-sm">{statusMessage}</p>}
      </div>
    </div>
  );
};

export default ProfileInfoText;
