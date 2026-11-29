'use client';
import ProfileInfo from '@components/organisms/profileInfo/ProfileInfo';
import MemoryAlbum from '@components/molecules/memoryAlbum/MemoryAlbum';
import { usePaired } from 'context/CoupleGate';

export default function MyVVUE() {
  const paired = usePaired();
  return <><ProfileInfo/><h2 className="border-b border-gray-200 p-3 text-center">앨범</h2>
    {paired ? <MemoryAlbum/> : <p className="p-6 text-center text-gray-600">저장된 추억이 없어요.</p>}</>;
}
