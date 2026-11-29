'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Map as KakaoMap, MapMarker } from 'react-kakao-maps-sdk';
import api from 'apis';

interface Visit {
  place: {id: number; placeName: string; x: string; y: string};
  memoryAtPlaceDtos: {memoryId: number; scheduleName: string; scheduleDate: string}[];
}
export default function MemoryMap() {
  const [visits,setVisits] = useState<Visit[]>([]);
  const [message,setMessage] = useState('장소를 불러오고 있어요.');
  const [ready,setReady] = useState(false);
  const [selected,select] = useState<number>();
  useEffect(() => {
    let live = true;
    api.get('/memory-place').then(res => {
      if (!live) return;
      if (res.status !== 200) {setMessage('장소를 불러오지 못했어요.'); return;}
      setVisits(res.data.placeMemories);
      setMessage(res.data.placeMemories.length ? '' : '아직 기록한 장소가 없어요.');
    });
    const init = () => {
      if (window.kakao?.maps?.load) window.kakao.maps.load(()=>{if(live)setReady(true);});
    };
    init();
    const script = document.querySelector('script[src*="dapi.kakao.com"]');
    script?.addEventListener('load',init);
    return ()=>{live=false;script?.removeEventListener('load',init);};
  },[]);
  const first = visits.find(v=>v.place.id===selected) || visits[0];
  return <main className="h-full overflow-auto bg-white p-4"><Link href="/main" className="text-navy-700">홈으로</Link>
    <h1 className="my-4 text-xl" style={{fontFamily:'Jua, sans-serif'}}>추억 지도</h1>
    {message && <p>{message}</p>}
    {first && ready && <KakaoMap center={{lat:Number(first.place.y),lng:Number(first.place.x)}} style={{height:'45vh'}}>
      {visits.map(v=><MapMarker key={v.place.id} position={{lat:Number(v.place.y),lng:Number(v.place.x)}} onClick={()=>select(v.place.id)}/>)}</KakaoMap>}
    {visits.map(v=><section className="border-b border-gray-200 py-3" key={v.place.id}><button onClick={()=>select(v.place.id)}>{v.place.placeName}</button>
      {v.memoryAtPlaceDtos.map(m=><Link className="block text-sm text-navy-700" key={m.memoryId} href={'/memory/'+m.memoryId}>{m.scheduleDate} · {m.scheduleName}</Link>)}</section>)}</main>;
}
