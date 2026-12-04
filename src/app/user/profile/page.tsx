'use client';

import React, { useEffect, useRef, useState } from 'react';
import { InputItem } from '@components/atoms/item/InputItem';
import { DateItem } from '@components/atoms/item/DateItem';
import moment from 'moment';
import FontSelector from '@components/atoms/fontSelector/FontSelector';
import Image from 'next/image';
import useSWR from 'swr';
import { ModifyUserProps, getUserInfoApi, modifyUserInfoApi } from 'apis/userApi';
import { IoImage } from 'react-icons/io5';
import { getImageId } from 'utils/uploadImage';
import Modal from '@components/atoms/modal/Modal';
import AgreeDisagreeButton from '@components/atoms/button/AgreeDisagreeButton';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { pendingInvite } from 'utils/invite';
import styles from './profile.module.css';
export type GenderType = 'MALE' | 'FEMALE';
export default function UserProfilePage() {
  const scrollArea = useRef<HTMLElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    const area = scrollArea.current;
    if (!viewport || !area) return;
    // Some keyboards cover the bottom of the layout viewport instead of resizing it.
    const syncKeyboardInset = () => {
      const covered = document.documentElement.clientHeight - viewport.height - viewport.offsetTop;
      area.style.setProperty('--keyboard-inset', Math.max(0, covered) + 'px');
    };
    syncKeyboardInset();
    window.addEventListener('resize', syncKeyboardInset);
    viewport.addEventListener('resize', syncKeyboardInset);
    viewport.addEventListener('scroll', syncKeyboardInset);
    return () => {
      window.removeEventListener('resize', syncKeyboardInset);
      viewport.removeEventListener('resize', syncKeyboardInset);
      viewport.removeEventListener('scroll', syncKeyboardInset);
    };
  }, []);
  const userInfoData = useSWR('userinfo', () => getUserInfoApi());
  const { data } = userInfoData;
  const router = useRouter();
  const [profileImage, setProfileImage] = useState<string>('');
  const [profileImageFile, setProfileImageFile] = useState<FileList>();
  const [nickname, setNickname] = useState<string>('');
  const [birthday, setBirthday] = useState(new Date());
  const selectedBirthday = moment(birthday).format('YYYY-MM-DD');
  const [gender, setGender] = useState<GenderType>();
  const [openModal, setOpenModal] = useState<boolean>(false);
  useEffect(() => {
    data?.data.nickname && setNickname(data?.data.nickname);
  }, [data]);
  const handleProfileImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const targetFiles = event.target.files as FileList;
    const targetFilesArray = Array.from(targetFiles);
    console.log(targetFilesArray);
    const selectedFiles = targetFilesArray.map((file) => {
      return URL.createObjectURL(file);
    });
    console.log(selectedFiles);
    setProfileImageFile(targetFiles);
    setProfileImage(selectedFiles[0]);
  };
  const handleNicknameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setNickname(event.target.value);
  };

  function handleBirthdayChange(date: Date) {
    setBirthday(date);
  }
  const handleChooseMale = () => {
    setGender('MALE');
  };
  const handleChooseFemale = () => {
    setGender('FEMALE');
  };

  // 입력 값 저장
  const handleSaveInput = async () => {
    if (!selectedBirthday || !nickname.trim() || !gender) {
      setOpenModal(true);
      return;
    }
    const pictureId = profileImageFile ? await getImageId(profileImageFile, 'USER_PROFILE') : undefined;
    if (profileImageFile && !pictureId) { toast('사진을 저장하지 못했어요.'); return; }
    const res = await modifyUserInfoApi({birthday: selectedBirthday, gender, nickname: nickname.trim(), pictureId});
    if (res.status === 200) {
      toast('프로필을 저장했어요.');
      router.replace(pendingInvite() ? '/invite' : '/main');
    } else toast('프로필을 저장하지 못했어요.');
  };

  return (
    <>
      <main ref={scrollArea} className={styles.profile}>
      <div className='flex min-h-full flex-col items-center gap-2 px-4 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))]'>
      <form className='flex w-full justify-center items-center flex-shrink-0'>
        <label
          className=' border border-navy-50 w-[200px] h-[200px]  rounded-full flex justify-center items-center'
          htmlFor='profileImage'
        >
          <div className='w-full h-full '>
            {profileImage ? (
              <Image
                src={profileImage}
                alt={'프로필 이미지'}
                width={200}
                height={200}
                  className='rounded-full w-full h-full object-cover'
                  
              />
            ) : (
              <div
                className={`text-2xl flex items-center justify-center gap-2 border rounded-full border-navy-100 text-navy-100 aspect-square `}
              >
                <IoImage />
              </div>
            )}
          </div>
        </label>
        <input
          type='file'
          id='profileImage'
          className='hidden'
          accept='image/*'
          onChange={handleProfileImage}
        />
      </form>
      <InputItem
        gender={gender}
        handleChooseMale={handleChooseMale}
        handleChooseFemale={handleChooseFemale}
        inputType='GENDER'
      >
        성별
      </InputItem>
      <InputItem value={nickname} onChange={handleNicknameChange} inputType='INPUT'>
        닉네임
      </InputItem>

      <DateItem isProfile value={birthday} handleDateChange={handleBirthdayChange}>
        생일
      </DateItem>

      <div className=' text-gray-700 text-center '>
        <FontSelector fontInfo='pretendard-thin-base'>
          입력하신 정보는 소중한 배우자에게만 보이며, 서비스 최적화를 위해서 사용됩니다.
        </FontSelector>
      </div>
      <button type='button' onClick={handleSaveInput} className='mt-4 w-full rounded-lg bg-navy-400 py-2 text-white'>
        <FontSelector fontInfo='pretendard-bold-lg'>시작하기</FontSelector>
      </button>
      </div>
      </main>
      <Modal openModal={openModal}>
        <div className='flex justify-center items-center w-full flex-col p-4 gap-4'>
          <div className='w-full text-center flex justify-center'>
            <FontSelector fontInfo='pretendard-regular-lg'>모든 정보를 입력해 주세요!</FontSelector>
          </div>
          <div className=' w-full flex justify-center items-center'>
            <AgreeDisagreeButton
              onClick={() => setOpenModal(false)}
              label='네'
              className=' w-full items-center content-center justify-items-center'
            />
          </div>
        </div>
      </Modal>
      </>
  );
}
