'use client';

import {useRef, useState, type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import useSWR, {useSWRConfig} from 'swr';
import Logo from 'assets/LogoOnly.png';
import StoredImage from '@components/atoms/image/StoredImage';
import {InputItem} from '@components/atoms/item/InputItem';
import {BottomButton} from '@components/atoms/button/BottomButton';
import ProfilePhotoPicker, {
  type PhotoStatus, type ProfilePhotoPickerHandle,
} from '@components/molecules/profileInfo/ProfilePhotoPicker';
import {getUserInfoApi, modifyUserInfoApi} from 'apis/userApi';
import {getImageId} from 'utils/uploadImage';

export default function EditProfilePage() {
  const router = useRouter();
  const {mutate} = useSWRConfig();
  const {data, error, mutate: refreshProfile} = useSWR('myInfo', getUserInfoApi);
  const picker = useRef<ProfilePhotoPickerHandle>(null);
  const saving = useRef(false);
  const [status, setStatus] = useState<PhotoStatus>('empty');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const [nicknameDraft, setNicknameDraft] = useState<string>();
  const profile = data?.data;
  const nickname = nicknameDraft ?? profile?.nickname ?? '';
  const nicknameChanged = Boolean(profile && nickname.trim() !== profile.nickname);
  const canSave = Boolean(profile && nickname.trim() &&
    (status === 'ready' || (status === 'empty' && nicknameChanged)));

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave || !picker.current || saving.current) return;
    saving.current = true;
    setBusy(true);
    setMessage('');
    try {
      const photo = await picker.current.exportPhoto();
      const pictureId = photo ? await getImageId(photo, 'USER_PROFILE') : undefined;
      if (photo && !pictureId) throw new Error('Photo upload failed');
      await modifyUserInfoApi({
        ...(nicknameChanged && {nickname: nickname.trim()}),
        ...(pictureId && {pictureId}),
      });
      await refreshProfile();
      void mutate('marriedInfo');
      router.replace('/myvvue/profile');
    } catch {
      setMessage('프로필을 저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <main className="vvue-scroll h-full bg-white text-gray-900" style={{fontFamily: 'Pretendard, sans-serif'}}>
      <form id="edit-profile" onSubmit={saveProfile} className="mx-auto flex max-w-sm flex-col items-center gap-3 px-4 pb-24 pt-8">
        {profile ? <>
          <ProfilePhotoPicker ref={picker} disabled={busy} onStatusChange={setStatus}
            currentPhoto={<StoredImage src={profile.picture?.url || Logo} width={224} height={224}
              alt="현재 내 프로필 사진" className="h-full w-full object-cover" />} />
          <InputItem inputType="INPUT" inputId="profile-nickname" disabled={busy} value={nickname}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => setNicknameDraft(event.target.value)}>
            닉네임
          </InputItem>
        </> : <p role={error ? 'alert' : 'status'} className="text-sm text-gray-600">
          {error ? '내 프로필을 불러오지 못했어요.' : '내 프로필을 불러오는 중이에요.'}
        </p>}
        {busy && <p role="status" className="text-sm text-gray-600">프로필을 저장하고 있어요.</p>}
        {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
      </form>
      <BottomButton type="submit" form="edit-profile" label="저장하기" onClick={() => {}}
        disabled={busy || !canSave} />
    </main>
  );
}
