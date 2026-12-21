'use client';
import Link from 'next/link';
import {useParams} from 'next/navigation';
import useSWR from 'swr';
import Loading from '@components/atoms/loading/Loading';
import MemoryEditor from '@components/memory/MemoryEditor';
import {getEachMemoryApi} from 'apis/memoryApi';
import {getUserInfoApi} from 'apis/userApi';

export default function EditMemoryPage() {
  const param = useParams()?.id;
  const id = typeof param === 'string' && /^[1-9]\d*$/.test(param) && Number.isSafeInteger(Number(param))
    ? param : null;
  const {data:viewer, error:viewerError} = useSWR('myInfo', getUserInfoApi);
  const {data:memory, error} = useSWR(id, () => getEachMemoryApi(Number(id)));
  if (!id || error || viewerError) return <p role="alert">추억을 불러오지 못했어요.</p>;
  if (!viewer || !memory) return <Loading/>;
  if (!memory.userMemories.some(entry => entry.user.id === viewer.data.id)) {
    return <main className="p-4"><p>수정할 내 추억이 없어요.</p><Link href={'/memory/' + id}>추억 상세로</Link></main>;
  }
  if (memory.placeMemories.some(row => row.comments.some(entry =>
    entry.user.id === viewer.data.id && !Array.isArray(entry.pictures)))) {
    return <p role="alert">장소 사진을 불러오지 못했어요. 잠시 후 다시 열어 주세요.</p>;
  }
  return <MemoryEditor key={id + ':' + viewer.data.id} memory={memory} viewerId={viewer.data.id}
    scheduleId={memory.scheduleInfo.id} scheduleName={memory.scheduleInfo.name} scheduleDate={memory.scheduleInfo.date}/>;
}
