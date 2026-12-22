'use client';
import ProfileInfo from '@components/organisms/profileInfo/ProfileInfo';
import MemoryAlbum from '@components/molecules/memoryAlbum/MemoryAlbum';
import { usePaired } from 'context/CoupleGate';

export default function MyVVUE() {
  const paired = usePaired();
  return <main className="flex h-full min-h-0 flex-col">
    <div className="shrink-0 border-b border-gray-200">
      <ProfileInfo/>
    </div>
    <h2 className="sr-only">앨범</h2>
    <div className="min-h-0 flex-1">{paired ? <MemoryAlbum/> :
      <p className="p-6 text-center text-gray-600">저장된 추억이 없어요.</p>}</div>
  </main>;
}
