import type {ReactNode} from 'react';
import Logo from 'assets/LogoOnly.png';
import ProfileImageView from '@components/atoms/image/ProfileImageView';
import type {UserProps} from 'apis/userApi';

export default function ProfileDetail({profile, photoAlt, status, error, children}: {
  profile?: Pick<UserProps, 'nickname' | 'picture'> & Partial<Pick<UserProps, 'birthday' | 'statusMessage'>>;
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
        {'birthday' in profile && <dl className="w-full divide-y divide-gray-100 rounded-xl bg-gray-50 px-4 text-left">
          <div className="py-3"><dt className="text-sm text-gray-600">생일</dt>
            <dd>{profile.birthday ? <time dateTime={profile.birthday}>{profile.birthday.replaceAll('-', '. ')}</time> : '아직 등록하지 않았어요'}</dd></div>
          <div className="py-3"><dt className="text-sm text-gray-600">한 줄 상태메시지</dt>
            <dd className="break-words">{profile.statusMessage || '아직 작성하지 않았어요'}</dd></div>
        </dl>}
        {children}
      </div>
    ) : <p role={error ? 'alert' : 'status'} className="text-center text-gray-600">{status}</p>}
  </main>;
}
