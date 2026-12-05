'use client';

import { ActionButton, ActionLink } from '@components/atoms/button/ActionButton';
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
      {text && <ActionButton variant="quiet" onClick={copyAddress}><IoCopyOutline size={14} aria-hidden="true"/>주소 복사</ActionButton>}
      <ActionLink variant="quiet" href={'https://map.kakao.com/link/' + destination} target="_blank" rel="noopener noreferrer">
        <IoOpenOutline size={14} aria-hidden="true"/>카카오맵으로 보기
      </ActionLink>
    </div>
    <span role="status" className="block text-xs text-navy-700">{notice}</span>
  </>;
}
