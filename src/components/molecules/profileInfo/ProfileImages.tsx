import ProfileImageView from '@components/atoms/image/ProfileImageView';
import React from 'react';
import Link from 'next/link';
import Logo from '../../../assets/LogoOnly.png';
import { cls } from 'utils/cls';
import { IoCreateOutline, IoHeart } from 'react-icons/io5';

export interface profileURLProps {
  imgUrl1: string | undefined;
  imgUrl2: string | undefined;
  showPartner: boolean;
}

const ProfileImages = (props: profileURLProps) => {
  return (
    <div className={cls('relative w-fit h-fit')}>
      <Link href="/myvvue/profile-photo" aria-label="내 프로필 사진 변경"
        className="group relative grid h-28 w-28 place-items-center overflow-hidden rounded-full bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600">
        <ProfileImageView src={props.imgUrl1 || Logo} alt="" sizeType="lg" />
        <span className="pointer-events-none absolute inset-0 bg-navy-600/10 group-hover:bg-navy-600/20" aria-hidden="true" />
        <span className="pointer-events-none absolute left-1/2 top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-navy-600" aria-hidden="true">
          <IoCreateOutline size={21} />
        </span>
      </Link>
      {props.showPartner && <>
        <div className="pointer-events-none absolute bottom-4 right-4 z-10" aria-hidden="true">
          <IoHeart size={24} color="#2E86FF" />
        </div>
        <ProfileImageView src={props.imgUrl2 || Logo} alt="상대방 프로필 사진" sizeType="md"
          className="absolute -bottom-2 -right-4 bg-white" />
      </>}
    </div>
  );
};

export default ProfileImages;
