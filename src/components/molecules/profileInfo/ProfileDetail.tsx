import type {ReactNode} from 'react';
import Logo from 'assets/LogoOnly.png';
import ProfileImageView from '@components/atoms/image/ProfileImageView';
import type {UserProps} from 'apis/userApi';

export default function ProfileDetail({profile, photoAlt, status, error, children}: {
  profile?: Pick<UserProps, 'nickname' | 'picture'>;
  photoAlt: string;
  status?: string;
  error?: boolean;
  children?: ReactNode;
}) {
  return <main className="vvue-scroll h-full bg-white px-4 py-8 text-gray-900" style={{fontFamily:'Pretendard, sans-serif'}}>
    {profile ? (
      <div className="mx-auto flex max-w-sm flex-col items-center gap-4 text-center">
        <ProfileImageView src={profile.picture?.url || Logo} alt={photoAlt} sizeType="xl" />
        <p className="w-full break-words text-xl font-semibold">{profile.nickname}</p>
        {children}
      </div>
    ) : <p role={error ? 'alert' : 'status'} className="text-center text-gray-600">{status}</p>}
  </main>;
}
