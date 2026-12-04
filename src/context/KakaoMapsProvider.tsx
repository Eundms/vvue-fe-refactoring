'use client';
import {createContext, useContext, useState, type ReactNode} from 'react';
import Script from 'next/script';

type Status = 'loading' | 'ready' | 'unavailable';
const MapsContext = createContext<Status>('unavailable');
export const useKakaoMaps = () => useContext(MapsContext);

export default function KakaoMapsProvider({mapsKey, children}: {mapsKey?: string; children: ReactNode}) {
  const [status, setStatus] = useState<Status>(mapsKey ? 'loading' : 'unavailable');
  return <MapsContext.Provider value={status}>
    {mapsKey && <Script
      src={`https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(mapsKey)}&libraries=services,clusterer&autoload=false`}
      onReady={() => {
        if (!window.kakao?.maps?.load) { setStatus('unavailable'); return; }
        window.kakao.maps.load(() => setStatus('ready'));
      }}
      onError={() => setStatus('unavailable')}
    />}
    {children}
  </MapsContext.Provider>;
}
