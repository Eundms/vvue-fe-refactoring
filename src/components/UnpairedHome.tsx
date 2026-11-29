'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { IoMailOutline, IoPersonAddOutline, IoLockClosedOutline, IoCalendarOutline, IoMapOutline } from 'react-icons/io5';
import api from 'apis';
import { watchInvite } from 'utils/watchInvite';
import couple from 'assets/defaultMainImg.png';

type Saved = { id: string; nickname: string; watch: string };
export default function UnpairedHome() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState<Saved[]>([]);
  useEffect(() => {
    let live = true;
    async function load() {
      const res = await api.get<Saved[]>('/invites/saved');
      if (live && res.status === 200) { setSaved(res.data); setLoaded(true); }
    }
    void load();
    window.addEventListener('focus', load);
    return () => { live = false; window.removeEventListener('focus', load); };
  }, []);
  useEffect(() => {
    const stop = saved.map(item => watchInvite(item.watch, () => {
      setSaved(previous => previous.filter(row => row.id !== item.id));
    }));
    return () => stop.forEach(close => close());
  }, [saved]);
  return <main className="h-full overflow-y-auto bg-white px-5 py-5 text-gray-900">
    <section className="flex items-center justify-between rounded-2xl bg-navy-50 px-5 py-4">
      <div><h1 className="text-2xl" style={{fontFamily:'Jua, sans-serif'}}>우리의 일정과 추억</h1>
        <p className="mt-2 text-sm text-gray-700">함께 기록할 상대방을 초대해 보세요.</p></div>
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-white">
        <Image src={couple} alt="" fill sizes="80px" className="object-cover object-[50%_67%]" /></div>
    </section>
    <div className="my-5 divide-y divide-gray-200 rounded-xl border border-gray-200">
      <Link href="/user/marry/code" className="flex items-center gap-3 p-4"><IoPersonAddOutline className="text-navy-600" size={22}/>상대방 초대하기<span className="ml-auto" aria-hidden>›</span></Link>
      <button className="flex w-full items-center gap-3 p-4" aria-expanded={open} onClick={()=>setOpen(!open)}>
        <IoMailOutline className="text-navy-600" size={22}/>받은 초대 보기<span className="ml-auto text-sm text-gray-600">{saved.length}건</span></button>
      {open && <div className="p-4 text-sm">{saved.length ? saved.map(item=><Link key={item.id} className="block py-2 text-navy-700" href={'/invite?saved='+item.id}>{item.nickname}님의 초대 보기</Link>) : loaded ? '받은 초대가 없어요.' : '초대를 확인하고 있어요.'}</div>}
    </div>
    <div className="grid grid-cols-2 gap-3">{[{name:'달력',url:'/calendar',Icon:IoCalendarOutline},{name:'추억 지도',url:'/memory-map',Icon:IoMapOutline}].map(({name,url,Icon})=>
      <Link key={url} href={url} aria-label={name+' · 연결 후 사용'} className="rounded-xl bg-gray-100 p-4">
        <Icon size={22}/><strong className="mt-3 block">{name}</strong><span className="mt-1 flex items-center gap-1 text-xs text-gray-700"><IoLockClosedOutline/> 연결 후 사용</span>
      </Link>)}</div>
  </main>;
}
