'use client';
import Link from 'next/link';
import ProfileInfo from '@components/organisms/profileInfo/ProfileInfo';
import MemoryAlbum from '@components/molecules/memoryAlbum/MemoryAlbum';
import { usePaired } from 'context/CoupleGate';

export default function MyVVUE() {
  const paired = usePaired();
  return <><ProfileInfo/><nav className="flex justify-around border-b border-gray-200 p-3">
    <span>앨범</span><Link href="/memory-map">추억 지도</Link></nav>
    {paired ? <MemoryAlbum/> : <p className="p-6 text-center text-gray-600">저장된 추억이 없어요.</p>}</>;
}
