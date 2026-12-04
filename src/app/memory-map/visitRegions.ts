import {useEffect, useState} from 'react';

export interface MapPlace {
  id: string;
  placeName: string;
  addressName?: string;
  roadAddressName?: string;
  x: string | null;
  y: string | null;
}
interface Region {province: string; district: string}

const provinces: Record<string,string> = {};
for (const names of [
  ['서울','서울특별시'], ['부산','부산광역시'], ['대구','대구광역시'], ['인천','인천광역시'],
  ['광주','광주광역시'], ['대전','대전광역시'], ['울산','울산광역시'], ['세종','세종특별자치시'],
  ['경기','경기도'], ['강원','강원도','강원특별자치도'], ['충북','충청북도'], ['충남','충청남도'],
  ['전북','전라북도','전북특별자치도'], ['전남','전라남도'], ['경북','경상북도'], ['경남','경상남도'],
  ['제주','제주도','제주특별자치도'],
]) for (const name of names) provinces[name]=names[0];

export function addressRegion(place:MapPlace): Region | undefined {
  const parts=(place.addressName || place.roadAddressName || '').trim().split(/\s+/);
  const province=provinces[parts[0]];
  if (!province) return;
  const district=parts[1] && /[시군구]$/.test(parts[1]) ? parts[1] : '';
  const subdistrict=district.endsWith('시') && parts[2]?.endsWith('구') ? ' '+parts[2] : '';
  return {province,district:district+subdistrict};
}

export function useVisitRegions(visits:{place:MapPlace}[],ready:boolean) {
  const [regions,setRegions]=useState<Record<string,Region>>({});
  useEffect(()=>{
    if (!ready) return;
    let active=true;
    const geocoder=new kakao.maps.services.Geocoder();
    async function resolve() {
      for (const {place} of visits) {
        if (!active) return;
        if (addressRegion(place) || place.x==null || place.y==null) continue;
        const region=await new Promise<Region | undefined>(done=>{
          geocoder.coord2RegionCode(Number(place.x),Number(place.y),(rows,status)=>{
            const row=rows?.find(r=>r.region_type==='B') ?? rows?.[0];
            done(status===kakao.maps.services.Status.OK && row ? {
              province:provinces[row.region_1depth_name] ?? row.region_1depth_name,
              district:row.region_2depth_name,
            } : undefined);
          });
        });
        if (active && region) setRegions(previous=>({...previous,[place.id]:region}));
      }
    }
    void resolve();
    return ()=>{active=false;};
  },[ready,visits]);
  return regions;
}
