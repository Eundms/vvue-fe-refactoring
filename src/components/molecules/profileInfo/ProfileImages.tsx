import ProfileImageView from '@components/atoms/image/ProfileImageView';
import React from 'react';
import Link from 'next/link';
import Logo from '../../../assets/LogoOnly.png';
import { cls } from 'utils/cls';
import { IoHeart } from 'react-icons/io5';

export interface profileURLProps {
  imgUrl1: string | undefined;
  imgUrl2: string | undefined;
  showPartner: boolean;
}

const ProfileImages = (props: profileURLProps) => {
  return (
    <div className={cls('relative w-fit h-fit')}>
      <Link href="/myvvue/profile" aria-label="내 프로필 보기"
        className="relative grid h-28 w-28 place-items-center overflow-hidden rounded-full bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600">
        <ProfileImageView src={props.imgUrl1 || Logo} alt="" sizeType="lg" />
      </Link>
      {props.showPartner && <>
        <div className="pointer-events-none absolute bottom-4 right-4 z-10" aria-hidden="true">
          <IoHeart size={24} color="#2E86FF" />
        </div>
        <Link href="/myvvue/profile/partner" aria-label="상대방 프로필 보기"
          className="absolute -bottom-2 -right-4 rounded-full bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600">
          <ProfileImageView src={props.imgUrl2 || Logo} alt="" sizeType="md" />
        </Link>
      </>}
    </div>
  );
};

export default ProfileImages;
