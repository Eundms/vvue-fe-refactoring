'use client';

import {useEffect, useState} from 'react';
import {IoCopyOutline, IoOpenOutline} from 'react-icons/io5';
import {useKakaoMaps} from 'context/KakaoMapsProvider';
import type {PlannedStop} from 'apis/schedulesApi';

export default function StopAddress({stop, showActions = false}: {stop:PlannedStop; showActions?:boolean}) {
  const {address, lat, lng} = stop;
  const status = useKakaoMaps();
  const [notice, setNotice] = useState('');
  const [resolved, setResolved] = useState<{lat:number; lng:number; address:string}>();
  useEffect(() => {
    if (address || lat == null || lng == null || status !== 'ready') return;
    let active = true;
    new kakao.maps.services.Geocoder().coord2Address(lng, lat, (rows, result) => {
      const row = rows?.[0];
      const text = row?.road_address?.address_name || row?.address?.address_name;
      if (active && result === kakao.maps.services.Status.OK && text) setResolved({lat, lng, address:text});
    });
    return () => {active = false;};
  }, [address, lat, lng, status]);
  const text = address || (resolved && resolved.lat === lat && resolved.lng === lng ? resolved.address : null);
  const addressLine = text && <span className="mt-0.5 block select-text whitespace-normal text-xs font-normal leading-4 text-[#687282]">{text}</span>;
  if (!showActions) return addressLine || null;

  let destination = 'search/' + encodeURIComponent(text || stop.name);
  if (stop.kakaoPlaceId) destination = 'map/' + encodeURIComponent(stop.kakaoPlaceId);
  else if (lat != null && lng != null) destination = 'map/' + encodeURIComponent(stop.name) + ',' + lat + ',' + lng;
  const actionStyle = 'inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-navy-700 hover:bg-navy-50 focus-visible:outline focus-visible:outline-2';
  async function copyAddress() {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setNotice('주소를 복사했어요.');
    } catch {
      setNotice('주소를 길게 눌러 복사해 주세요.');
    }
  }
  return <>
    {addressLine}
    <div className="-ml-2 flex flex-wrap items-center">
      {text && <button type="button" className={actionStyle} onClick={copyAddress}><IoCopyOutline size={14} aria-hidden="true"/>주소 복사</button>}
      <a className={actionStyle} href={'https://map.kakao.com/link/' + destination} target="_blank" rel="noopener noreferrer">
        <IoOpenOutline size={14} aria-hidden="true"/>카카오맵으로 보기
      </a>
    </div>
    <span role="status" className="block text-xs text-navy-700">{notice}</span>
  </>;
}
