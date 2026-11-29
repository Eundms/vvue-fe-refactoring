'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import couple from 'assets/defaultMainImg.png';
import styles from './empty-map.module.css';
import { Map as KakaoMap, MapMarker } from 'react-kakao-maps-sdk';
import api from 'apis';

interface Visit {
  place: {id: number; placeName: string; x: string; y: string};
  memoryAtPlaceDtos: {memoryId: number; scheduleName: string; scheduleDate: string}[];
}
export default function MemoryMap() {
  const [visits,setVisits] = useState<Visit[]>([]);
  const [status,setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [ready,setReady] = useState(false);
  const [selected,select] = useState<number>();
  useEffect(() => {
    let live = true;
    api.get('/memory-place').then(res => {
      if (!live) return;
      if (res.status !== 200) {setStatus('error'); return;}
      setVisits(res.data.placeMemories);
      setStatus('loaded');
    });
    const init = () => {
      if (window.kakao?.maps?.load) window.kakao.maps.load(()=>{if(live)setReady(true);});
    };
    init();
    const script = document.querySelector('script[src*="dapi.kakao.com"]');
    script?.addEventListener('load',init);
    return ()=>{live=false;script?.removeEventListener('load',init);};
  },[]);
  const mappedVisits = visits.filter(v => v.place.x != null && v.place.y != null);
  const first = mappedVisits.find(v=>v.place.id===selected) || mappedVisits[0];
  return <main className="h-full overflow-auto bg-white p-4">
    {status === 'loading' && <p role="status">장소를 불러오고 있어요.</p>}
    {status === 'error' && <p role="alert">장소를 불러오지 못했어요.</p>}
    {status === 'loaded' && visits.length === 0 && <section className="flex min-h-full flex-col items-center justify-center py-8 text-center">
      <div className={styles.illustration} aria-hidden="true">
        <div className={styles.river} />
        <div className={styles.route} />
        <div className={styles.pin}><Image src={couple} alt="" fill sizes="60px" className={styles.photo} /></div>
      </div>
      <h1 className="mt-6 text-xl text-gray-900" style={{fontFamily:'Jua, sans-serif'}}>아직 기록한 장소가 없어요</h1>
      <p className="mt-2 text-sm leading-6 text-gray-600">달력에서 함께한 일정을 골라<br/>장소와 추억을 남겨 보세요.</p>
      <Link href="/calendar" className="mt-5 rounded-xl bg-navy-50 px-5 py-3 text-sm font-bold text-navy-700">달력에서 일정 보기</Link>
    </section>}
    {first && ready && <KakaoMap center={{lat:Number(first.place.y),lng:Number(first.place.x)}} style={{height:'45vh'}}>
      {mappedVisits.map(v=><MapMarker key={v.place.id} position={{lat:Number(v.place.y),lng:Number(v.place.x)}} onClick={()=>select(v.place.id)}/>)}</KakaoMap>}
    {visits.map(v=><section className="border-b border-gray-200 py-3" key={v.place.id}><button onClick={()=>select(v.place.id)}>{v.place.placeName}</button>
      {v.memoryAtPlaceDtos.map(m=><Link className="block text-sm text-navy-700" key={m.memoryId} href={'/memory/'+m.memoryId}>{m.scheduleDate} · {m.scheduleName}</Link>)}</section>)}</main>;
}
