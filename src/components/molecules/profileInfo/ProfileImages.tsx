import ProfileImageView from '@components/atoms/image/ProfileImageView';
import React from 'react';
import Link from 'next/link';
import Logo from '../../../assets/LogoOnly.png';

export interface profileURLProps {
  imgUrl1: string | undefined;
  imgUrl2: string | undefined;
  showPartner: boolean;
}

const ProfileImages = ({imgUrl1, imgUrl2, showPartner}: profileURLProps) => (
  <div className="flex shrink-0 items-center">
    <Link href="/myvvue/profile" aria-label="내 프로필 보기"
      className="grid h-12 w-12 place-items-center rounded-full focus-visible:outline">
      <ProfileImageView src={imgUrl1 || Logo} alt="" sizeType="md" />
    </Link>
    {showPartner && <Link href="/myvvue/profile/partner" aria-label="상대방 프로필 보기"
      className="grid h-11 w-11 place-items-center rounded-full focus-visible:outline">
      <ProfileImageView src={imgUrl2 || Logo} alt="" sizeType="sm" />
    </Link>}
  </div>
);

export default ProfileImages;
