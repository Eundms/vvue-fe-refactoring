import type {ReactNode} from 'react';
import { LoadingRegion, Skeleton } from '@components/atoms/loading/Skeleton';
import Logo from 'assets/LogoOnly.png';
import ProfileImageView from '@components/atoms/image/ProfileImageView';
import type {UserProps} from 'apis/userApi';
import ActionIconButton from '@components/atoms/button/ActionIconButton';

export type EditableFact = 'birthday' | 'statusMessage';
export default function ProfileDetail({profile, photoAlt, photoAction, status, error, loading, children, onEdit}: {
  profile?: Pick<UserProps, 'nickname' | 'picture'> & Partial<Pick<UserProps, 'birthday' | 'statusMessage'>>;
  photoAlt: string;
  photoAction?: ReactNode;
  status?: string;
  error?: boolean;
  loading: boolean;
  children?: ReactNode;
  onEdit?: (field: EditableFact) => void;
}) {
  return <main className="vvue-scroll h-full bg-white px-4 py-8 text-gray-900">
    {profile ? (
      <div className="mx-auto flex max-w-sm flex-col items-center gap-4 text-center">
        <div className="relative h-48 w-48">
          <ProfileImageView src={profile.picture?.url || Logo} alt={photoAlt} sizeType="xl" />
          {photoAction && <div className="absolute bottom-0 right-0 flex">{photoAction}</div>}
        </div>
        <p className="w-full break-words text-xl font-semibold">{profile.nickname}</p>
        {'birthday' in profile && <dl className="w-full divide-y divide-gray-100 rounded-xl bg-gray-50 px-4 text-left">
          {(['birthday','statusMessage'] as const).map(field => {
            const birthday = field === 'birthday';
            const label = birthday ? '생일' : '한 줄 상태메시지';
            return <div key={field} className="py-3">
              <dt className="text-sm text-gray-600">
                {onEdit && <span className="float-right -mr-2 ml-2">
                  <ActionIconButton compact action="edit" label={birthday ? '생일 수정' : '상태메시지 수정'} onClick={()=>onEdit(field)} />
                </span>}
                {label}
              </dt>
              <dd className="break-words">{birthday
                ? profile.birthday ? <time dateTime={profile.birthday}>{profile.birthday.replaceAll('-', '. ')}</time> : '아직 등록하지 않았어요'
                : profile.statusMessage || '아직 작성하지 않았어요'}</dd>
            </div>;
          })}
        </dl>}
        {children}
      </div>
    ) : loading ? <LoadingRegion label={status ?? '프로필을 불러오는 중'}>
        <div className="mx-auto flex max-w-sm flex-col items-center gap-4">
          <Skeleton className="h-48 w-48 rounded-full" />
          <Skeleton className="h-6 w-32 rounded-md" />
          <Skeleton className="h-4 w-48 max-w-full rounded-md" />
        </div>
      </LoadingRegion> : <p role={error ? 'alert' : 'status'} className="text-center text-gray-600">{status}</p>}
  </main>;
}
