'use client';

import {useRef, useState} from 'react';
import {useRouter} from 'next/navigation';
import useSWR, {useSWRConfig} from 'swr';
import Logo from 'assets/LogoOnly.png';
import StoredImage from '@components/atoms/image/StoredImage';
import {BottomButton} from '@components/atoms/button/BottomButton';
import ProfilePhotoPicker, {
  type PhotoStatus, type ProfilePhotoPickerHandle,
} from '@components/molecules/profileInfo/ProfilePhotoPicker';
import {getUserInfoApi, modifyUserInfoApi} from 'apis/userApi';
import {getImageId} from 'utils/uploadImage';

export default function ProfilePhotoPage() {
  const router = useRouter();
  const {mutate} = useSWRConfig();
  const {data, mutate: refreshProfile} = useSWR('myInfo', getUserInfoApi);
  const picker = useRef<ProfilePhotoPickerHandle>(null);
  const saving = useRef(false);
  const [status, setStatus] = useState<PhotoStatus>('empty');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function savePhoto() {
    if (status !== 'ready' || !picker.current || saving.current) return;
    saving.current = true;
    setBusy(true);
    setMessage('');
    try {
      const photo = await picker.current.exportPhoto();
      const pictureId = photo && await getImageId(photo, 'USER_PROFILE');
      if (!pictureId) throw new Error('Photo upload failed');
      await modifyUserInfoApi({pictureId});
      await refreshProfile();
      void mutate('marriedInfo');
      router.replace('/myvvue');
    } catch {
      setMessage('프로필 사진을 저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <main className="vvue-scroll h-full bg-white text-gray-900" style={{fontFamily: 'Pretendard, sans-serif'}}>
      <div className="mx-auto flex max-w-sm flex-col items-center px-4 pb-24 pt-8">
        <ProfilePhotoPicker ref={picker} disabled={busy} onStatusChange={setStatus}
          currentPhoto={<StoredImage src={data?.data.picture?.url || Logo} width={224} height={224}
            alt="현재 내 프로필 사진" className="h-full w-full object-cover" />} />
        {busy && <p role="status" className="mt-3 text-sm text-gray-600">프로필 사진을 저장하고 있어요.</p>}
        {message && <p role="alert" className="mt-3 text-sm text-red-700">{message}</p>}
      </div>
      <BottomButton type="button" label="저장하기" onClick={() => void savePhoto()}
        disabled={busy || status !== 'ready'} />
    </main>
  );
}
