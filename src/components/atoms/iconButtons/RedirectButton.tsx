import { useRouter } from 'next/navigation';
import React from 'react';
import { IoArrowBack } from 'react-icons/io5';
import { cls } from 'utils/cls';

export const RedirectButton = () => {
  const router = useRouter();

  const handleMoveBack = () => {
    router.back();
  };

  return (
    <button type="button" aria-label="뒤로 가기" onClick={handleMoveBack} className={cls('text-gray-900')}>
      <IoArrowBack fontSize='20' />
    </button>
  );
};
