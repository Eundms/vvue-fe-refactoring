import Image from 'next/image';
import Link from 'next/link';
import {IoChevronForward} from 'react-icons/io5';
import heart from 'assets/HeartIcon.png';
import {useBucket} from 'apis/bucketApi';

export function BucketEntry() {
  const {board} = useBucket();
  const count = board?.items.filter(i=>!i.completedOn).length;
  return <Link href="/myvvue/bucket" prefetch={false}
    className="mx-4 flex min-h-[54px] items-center gap-2.5 rounded-xl bg-navy-50 px-4 text-navy-700">
    <Image src={heart} width={23} alt="" unoptimized/>
    <strong className="flex-1">우리의 버킷리스트</strong>
    {!!count && <span className="text-sm font-semibold">{count}개</span>}
    <IoChevronForward aria-hidden size={16}/>
  </Link>;
}
