'use client';
import {useEffect, useState} from 'react';
import {Map as KakaoMap, CustomOverlayMap, ZoomControl} from 'react-kakao-maps-sdk';
import {useKakaoMaps} from 'context/KakaoMapsProvider';
import type {PlannedStop} from 'apis/schedulesApi';

type Props = { stops: PlannedStop[]; compact?: boolean; onSelectStop?: (index: number) => void; selectedIndex?: number; onPick?: (lat: number, lng: number) => void };
const initialCenter = {lat:37.546, lng:127.042};

export default function VisitMap({stops, compact = false, onSelectStop, selectedIndex, onPick}: Props) {
  const status = useKakaoMaps();
  const [map, setMap] = useState<kakao.maps.Map>();
  useEffect(() => {
    if (!map) return;
    const points = stops.flatMap(s => s.lat == null || s.lng == null ? [] : [new kakao.maps.LatLng(s.lat,s.lng)]);
    if (points.length === 1) { map.setLevel(3); map.setCenter(points[0]); }
    if (points.length > 1) {
      const bounds = new kakao.maps.LatLngBounds();
      points.forEach(point => bounds.extend(point));
      map.setBounds(bounds,34,32,32,32);
    }
  }, [map, stops]);
  return <div role="region" aria-label={compact ? "방문한 장소 지도" : "방문 예정 장소 지도"} className="relative z-0 w-full overflow-hidden rounded-2xl bg-navy-50" style={{height:compact ? 128 : onPick ? '32vh' : 190,minHeight:compact ? 128 : 165}}>
    {status === 'ready' ? <KakaoMap center={initialCenter} level={5} scrollwheel={false} style={{width:'100%',height:'100%'}}
      onCreate={setMap} onClick={(_,e) => onPick?.(+e.latLng.getLat().toFixed(6),+e.latLng.getLng().toFixed(6))}>
      {!compact && <ZoomControl/>}
      {stops.map((stop,i) => {
        if (stop.lat == null || stop.lng == null) return null;
        const label = `${i+1}번째 장소 ${stop.name}`;
        const face = <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-white bg-navy-600 text-sm leading-none text-white shadow-md" style={{fontFamily:'Jua, sans-serif'}}>{i+1}</span>;
        return <CustomOverlayMap key={i} position={{lat:stop.lat,lng:stop.lng}} yAnchor={onSelectStop ? 0.5 : 1} clickable={!!onSelectStop}>
          {onSelectStop ? <button type="button" aria-label={label} aria-pressed={selectedIndex === i} title={stop.name}
            className="grid h-10 w-10 place-items-center rounded-full focus-visible:outline focus-visible:outline-navy-600"
            onClick={() => onSelectStop(i)}>{face}</button> :
            <span title={stop.name} aria-label={label}>{face}</span>}
        </CustomOverlayMap>;
      })}
    </KakaoMap> : <p role="status" className="grid h-full place-items-center text-sm">{status === 'loading' ? '카카오맵을 불러오는 중이에요.' : '지도를 불러오지 못했어요.'}</p>}
  </div>;
}
