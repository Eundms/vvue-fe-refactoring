import {useRef, useState} from 'react';
import api from 'apis';
import {IoLocationOutline, IoChevronForward, IoSearchOutline} from 'react-icons/io5';
import {ActionButton} from '@components/atoms/button/ActionButton';
import SelectField from '@components/atoms/input/SelectField';
import PlaceResultButton from '@components/atoms/button/PlaceResultButton';
import {useKakaoMaps} from 'context/KakaoMapsProvider';
import type {MapPlace} from './visitRegions';

type Result = kakao.maps.services.PlacesSearchResultItem;

interface SourceVisit {memoryId:number; date:string; title:string; placeId:string}
export type LinkSource = Pick<MapPlace,'id'|'placeName'> & {visits:SourceVisit[]};

export default function LinkKakaoPlace({source, currentId, onEditing, onLinked}: {source:LinkSource; currentId?:string; onEditing:(active:boolean)=>void; onLinked:(targetId:string)=>void}) {
  const maps = useKakaoMaps();
  const [open,setOpen] = useState(false);
  const [query,setQuery] = useState(source.placeName);
  const [results,setResults] = useState<Result[]>([]);
  const [selected,setSelected] = useState<Result>();
  const [message,setMessage] = useState('');
  const [saving,setSaving] = useState(false);
  const [confirmUnlink,setConfirmUnlink] = useState(false);
  const [scope,setScope] = useState<'ONE'|'ALL'>('ONE');
  const [visitId,setVisitId] = useState(() => source.visits.find(v=>v.placeId===(currentId ?? source.id))?.memoryId);
  const affected = scope==='ALL' ? source.visits : source.visits.filter(v=>v.memoryId===visitId);
  const searchId = useRef(0);

  function search(term = query) {
    if (!term.trim() || maps !== 'ready') return;
    const id = ++searchId.current;
    setSelected(undefined);
    setResults([]);
    setMessage('검색 중…');
    new kakao.maps.services.Places().keywordSearch(term.trim(), (rows,status) => {
      if (searchId.current !== id) return;
      setResults(rows.slice(0,8));
      setMessage(status === kakao.maps.services.Status.ERROR ? '검색하지 못했어요. 다시 시도해 주세요.'
        : rows.length ? '' : '검색 결과가 없어요. 지점명이나 주소로 찾아보세요.');
    });
  }

  async function save(unlink:boolean) {
    if (saving || !affected.length || (!unlink && !selected)) return;
    setSaving(true);
    try {
      const destination = !unlink && selected ? {kakaoId:selected.id,name:selected.place_name,
        address:selected.road_address_name || selected.address_name,longitude:selected.x,latitude:selected.y} : null;
      const response = await api.put('/memory-place/'+source.id+'/visits',{
        scope, destination, visits:affected.map(({memoryId,placeId})=>({memoryId,placeId})),
      });
      if (response.status !== 200) throw new Error();
      onLinked(destination?.kakaoId ?? source.id);
    } catch {
      setMessage('저장하지 못했어요. 지도를 다시 열어 방문 날짜와 현재 지점을 확인해 주세요.');
    } finally {setSaving(false);}
  }

  function beginSearch() {
    setQuery(source.placeName);
    setMessage('');
    setOpen(true);
    onEditing(true);
    search(source.placeName);
  }
  function cancelSearch() {
    searchId.current++;
    setOpen(false);
    setResults([]);
    setSelected(undefined);
    setMessage('');
    onEditing(false);
  }

  const visitPicker = <fieldset disabled={saving} className="space-y-2 border-t border-gray-200 pt-4">
    <legend className="sr-only">변경할 방문</legend>
    {source.visits.length > 1 && <div className="flex flex-wrap gap-3">
      <label><input type="radio" checked={scope==='ONE'} onChange={()=>setScope('ONE')}/> 이날만 변경</label>
      <label><input type="radio" checked={scope==='ALL'} onChange={()=>setScope('ALL')}/> 전체 방문 변경</label>
    </div>}
    {scope==='ONE' && source.visits.length>1 && <label className="block text-sm">방문 선택
      <SelectField className="mt-1" value={visitId}
        onChange={e=>setVisitId(Number(e.target.value))}>
        {source.visits.map(v=><option key={v.memoryId} value={v.memoryId}>{v.date} · {v.title}</option>)}
      </SelectField></label>}
    {scope==='ALL' && <p className="text-sm font-semibold">적용할 방문 {affected.length}개</p>}
    <ul aria-label="변경할 방문 날짜" className="space-y-1 text-sm text-gray-700">{affected.map(v=><li key={v.memoryId}>
      <time>{v.date}</time> · {v.title}</li>)}</ul>
  </fieldset>;

  if (!open) return currentId ? <section aria-label={source.placeName+' 연결 관리'} className="space-y-2 py-3">
    <strong>{source.placeName}</strong>
    {confirmUnlink ? <>
      {visitPicker}
      <p className="my-2 text-sm">연결을 해제하면 ‘{source.placeName}’ 이름으로 다시 보여요. 사진과 글은 그대로 남아요.</p>
      <ActionButton variant="secondary" disabled={saving} onClick={()=>save(true)}>해제하기</ActionButton>
      <ActionButton variant="quiet" disabled={saving} onClick={()=>{setConfirmUnlink(false);setMessage('');}}>취소</ActionButton>
      {message && <p role="status">{message}</p>}
    </> : <div className="mt-2 flex flex-wrap gap-2">
      <ActionButton variant="secondary" onClick={beginSearch}>다른 지점으로 변경</ActionButton>
      <ActionButton variant="quiet" onClick={()=>setConfirmUnlink(true)}>연결 해제</ActionButton>
    </div>}
  </section> : <ActionButton variant="quiet" aria-label="카카오맵 장소 연결" onClick={beginSearch} className="!px-0">
    <IoLocationOutline size={17} aria-hidden/>카카오맵에 연결<IoChevronForward size={14} aria-hidden/>
  </ActionButton>;
  return <section aria-label="카카오맵 장소 연결" className="space-y-4 pb-5 pt-3">
    <form onSubmit={e=>{e.preventDefault();search();}} className="flex items-center gap-2">
      <label className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-xl border border-gray-300 bg-white px-3 focus-within:border-navy-500">
        <IoSearchOutline size={18} aria-hidden className="shrink-0 text-gray-600"/>
        <input aria-label="카카오 장소 검색어" placeholder="장소명 또는 주소" className="min-w-0 flex-1 bg-transparent py-2 outline-none" value={query}
          disabled={saving} onChange={e=>{searchId.current++;setQuery(e.target.value);setResults([]);setSelected(undefined);setMessage('');}}/>
      </label>
      <ActionButton type="submit" variant="secondary" disabled={saving || maps!=='ready' || !query.trim()}>검색</ActionButton>
    </form>
    {maps!=='ready' && <p role="status">{maps==='loading'?'지도를 불러오는 중이에요.':'카카오맵을 불러오지 못했어요. 잠시 후 다시 열어 주세요.'}</p>}
    {results.length>0 && !selected && <ul aria-label="카카오 검색 결과" className="divide-y divide-gray-200">{results.map(r=><li key={r.id}>
      <PlaceResultButton name={r.place_name} address={r.road_address_name || r.address_name} onClick={()=>setSelected(r)}/>
    </li>)}</ul>}
    {(source.visits.length>1 || selected) && visitPicker}
    {selected && <div className="space-y-1 rounded-xl border border-gray-200 p-3"><strong>{selected.place_name}</strong><p className="text-sm text-gray-700">{selected.road_address_name || selected.address_name}</p>
      <p className="mt-2 text-sm">‘{source.placeName}’에 남긴 추억을 이 지점에 모을까요?</p>
      <ActionButton className="mt-3 w-full" disabled={saving} onClick={()=>save(false)}>{saving?'연결 중…':'이 지점에 연결'}</ActionButton></div>}
    {message && <p role="status" className="text-sm">{message}</p>}
    <ActionButton variant="quiet" disabled={saving} onClick={cancelSearch}>취소</ActionButton>
  </section>;
}
