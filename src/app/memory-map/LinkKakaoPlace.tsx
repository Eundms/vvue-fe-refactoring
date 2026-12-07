import {useRef, useState} from 'react';
import api from 'apis';
import {ActionButton} from '@components/atoms/button/ActionButton';
import PlaceResultButton from '@components/atoms/button/PlaceResultButton';
import {useKakaoMaps} from 'context/KakaoMapsProvider';
import type {MapPlace} from './visitRegions';

type Result = kakao.maps.services.PlacesSearchResultItem;

export default function LinkKakaoPlace({source, onLinked}: {source:MapPlace; onLinked:(targetId:string)=>void}) {
  const maps = useKakaoMaps();
  const [open,setOpen] = useState(false);
  const [query,setQuery] = useState(source.placeName);
  const [results,setResults] = useState<Result[]>([]);
  const [selected,setSelected] = useState<Result>();
  const [message,setMessage] = useState('');
  const [saving,setSaving] = useState(false);
  const searchId = useRef(0);

  function search() {
    if (!query.trim() || maps !== 'ready') return;
    const id = ++searchId.current;
    setSelected(undefined);
    setResults([]);
    setMessage('검색 중…');
    new kakao.maps.services.Places().keywordSearch(query.trim(), (rows,status) => {
      if (searchId.current !== id) return;
      setResults(rows.slice(0,8));
      setMessage(status === kakao.maps.services.Status.ERROR ? '검색하지 못했어요. 다시 시도해 주세요.'
        : rows.length ? '' : '검색 결과가 없어요. 지점명이나 주소로 찾아보세요.');
    });
  }

  async function link() {
    if (!selected || saving) return;
    setSaving(true);
    try {
      const response = await api.put('/memory-place/'+source.id+'/link',{
        kakaoId:selected.id, name:selected.place_name, address:selected.road_address_name || selected.address_name,
        longitude:selected.x, latitude:selected.y,
      });
      if (response.status !== 200) throw new Error();
      onLinked(selected.id);
    } catch {
      setMessage('연결하지 못했어요. 지점을 확인하고 다시 시도해 주세요.');
    } finally {setSaving(false);}
  }

  if (!open) return <ActionButton variant="secondary" onClick={()=>setOpen(true)}>카카오맵 장소 연결</ActionButton>;
  return <section aria-label="카카오맵 장소 연결" className="rounded-xl bg-navy-50 p-3">
    <form onSubmit={e=>{e.preventDefault();search();}} className="flex items-center gap-2">
      <input aria-label="카카오 장소 검색어" className="min-w-0 flex-1 rounded-lg bg-white p-2" value={query}
        disabled={saving} onChange={e=>{searchId.current++;setQuery(e.target.value);setResults([]);setSelected(undefined);setMessage('');}}/>
      <ActionButton type="submit" variant="secondary" disabled={saving || maps!=='ready' || !query.trim()}>검색</ActionButton>
    </form>
    {maps!=='ready' && <p role="status">{maps==='loading'?'지도를 불러오는 중이에요.':'카카오맵을 불러오지 못했어요. 잠시 후 다시 열어 주세요.'}</p>}
    {results.length>0 && !selected && <ul aria-label="카카오 검색 결과">{results.map(r=><li key={r.id}>
      <PlaceResultButton name={r.place_name} address={r.road_address_name || r.address_name} onClick={()=>setSelected(r)}/>
    </li>)}</ul>}
    {selected && <div className="my-3"><strong>{selected.place_name}</strong><p className="text-sm text-gray-700">{selected.road_address_name || selected.address_name}</p>
      <p className="mt-2 text-sm">‘{source.placeName}’에 남긴 추억을 이 지점에 모을까요?</p>
      <ActionButton disabled={saving} onClick={link}>{saving?'연결 중…':'이 지점에 연결'}</ActionButton></div>}
    {message && <p role="status" className="text-sm">{message}</p>}
    <ActionButton variant="quiet" disabled={saving} onClick={()=>{searchId.current++;setOpen(false);setResults([]);setSelected(undefined);setMessage('');}}>취소</ActionButton>
  </section>;
}
