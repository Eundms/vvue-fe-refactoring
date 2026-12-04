'use client';
import {IoChevronUp, IoCloseOutline, IoMapOutline} from 'react-icons/io5';
import {useKakaoMaps} from 'context/KakaoMapsProvider';
import VisitMap from './VisitMap';
import StopAddress from './StopAddress';
import FontSelector from './atoms/fontSelector/FontSelector';
import { useMemo, useRef, useState } from 'react';
import type { PlannedStop } from 'apis/schedulesApi';

type Props = { places: PlannedStop[]; onChange: (places: PlannedStop[]) => void };

export default function PlannedPlaceInputs({ places, onChange }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened,setOpened] = useState(false);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<PlannedStop>({name:''});
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<(PlannedStop & {address: string})[]>([]);
  const [message, setMessage] = useState('');
  const searchId = useRef(0);
  const searchable = useKakaoMaps() === 'ready';
  const pins = useMemo(() => {
    const copy = places.slice();
    copy[index] = {name:'선택한 위치',lat:draft.lat,lng:draft.lng};
    return copy;
  }, [places,index,draft.lat,draft.lng]);
  function open(i:number) {
    setIndex(i); setDraft(places[i] ?? {name:''}); setResults([]); setMessage(''); setQuery('');
    searchId.current++; setOpened(true); dialog.current?.showModal();
  }
  function search() {
    if (!query.trim() || !searchable) return;
    const id = ++searchId.current;
    setMessage('검색 중…'); setResults([]);
    new window.kakao.maps.services.Places().keywordSearch(query.trim(), (rows,status) => {
      if (id !== searchId.current) return;
      const found = rows.slice(0,6).map(r=>({kakaoPlaceId:r.id,name:r.place_name,lat:Number(r.y),lng:Number(r.x), address:r.road_address_name || r.address_name}));
      setResults(found);
      setMessage(status === kakao.maps.services.Status.ERROR ? '검색할 수 없어요. 지도에서 위치를 골라 주세요.' : found.length ? '' : '검색 결과가 없어요.');
    });
  }
  function save() {
    const next = places.slice(); next[index] = {...draft,name:draft.name.trim()};
    onChange(next); dialog.current?.close();
  }
  return <section style={{fontFamily:"Pretendard, sans-serif"}} aria-label="방문 예정 장소" className="flex w-full flex-col gap-2 bg-white px-2 py-4">
    <FontSelector fontInfo="jua-regular-16px">방문 예정 장소</FontSelector>
    {places.some(p=>p.lat!=null) && <VisitMap stops={places}/>}

      <div className="flex flex-col gap-2 text-[#424242]">
        {places.map((place,i)=><div key={i} className="flex items-center gap-2 border-b border-navy-50 py-2">
          <span aria-hidden="true" style={{fontFamily:"Jua, sans-serif"}} className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy-600 text-sm text-white">{i+1}</span>
          <button type="button" className="min-w-0 flex-1 truncate py-1 text-left text-sm font-semibold text-navy-900" onClick={()=>open(i)}><span className="block truncate">{place.name}</span><StopAddress stop={place}/>{place.memo && <span className="mt-0.5 block truncate text-xs font-normal text-[#676f7b]">{place.memo}</span>}</button>
          {i>0 && <button type="button" className="grid h-9 w-9 place-items-center rounded-lg bg-navy-50 text-navy-700" aria-label={place.name+' 위로'} onClick={()=>{
            const next=places.slice(); [next[i-1],next[i]]=[next[i],next[i-1]]; onChange(next);
          }}><IoChevronUp aria-hidden="true" size={18}/></button>}
          <button type="button" className="grid h-9 w-9 place-items-center rounded-lg bg-navy-50 text-navy-700" aria-label={place.name+' 삭제'} onClick={()=>onChange(places.filter((_,j)=>j!==i))}><IoCloseOutline aria-hidden="true" size={18}/></button>
        </div>)}
        <button type="button" className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy-50 py-2.5 text-sm font-semibold text-navy-700" onClick={()=>open(places.length)}><IoMapOutline aria-hidden="true" size={16}/>지도에서 장소 추가</button>
      </div>
    <dialog ref={dialog} onClose={()=>setOpened(false)} aria-labelledby="visit-picker-title" className="fixed inset-x-0 bottom-0 top-auto mx-auto mb-0 max-h-[90dvh] w-full max-w-lg overflow-auto rounded-t-3xl bg-white p-5 backdrop:bg-black/30">
      <header className="mb-4 flex items-center justify-between">
        <h2 id="visit-picker-title" style={{fontFamily:'Jua, sans-serif'}} className="text-lg">방문 장소 선택</h2>
        <button type="button" aria-label="닫기" className="grid h-9 w-9 place-items-center rounded-full text-gray-600" onClick={()=>dialog.current?.close()}>
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
        </button>
      </header>
      {searchable && <form role="search" className="mb-3 flex gap-2" onSubmit={e=>{e.preventDefault();search();}}>
        <input aria-label="장소 검색" className="min-w-0 flex-1 rounded-lg bg-[#E5F0FF] px-3 py-2" placeholder="장소명 또는 주소 검색" value={query} onChange={e=>{setQuery(e.target.value);setResults([]);setMessage('');searchId.current++;}}/>
        <button type="submit" disabled={!query.trim()} className="rounded-lg bg-navy-100 px-4 text-sm font-semibold text-navy-800 disabled:opacity-50">검색</button>
      </form>}
      {message && <p role="status" className="mb-2 text-sm text-gray-600">{message}</p>}
      {results.length>0 && <ul className="mb-3 max-h-44 divide-y overflow-y-auto">
        {results.map((r,i)=><li key={i}><button type="button" className="block w-full px-1 py-2 text-left" onClick={()=>{setDraft(p=>({...p,address:r.address,kakaoPlaceId:r.kakaoPlaceId,name:r.name,lat:r.lat,lng:r.lng}));setResults([]);setQuery(r.name);}}>
          <span className="block text-sm">{r.name}</span><span className="block text-xs text-gray-600">{r.address}</span>
        </button></li>)}
      </ul>}
      {opened && <VisitMap stops={pins} onPick={(lat,lng)=>setDraft(p=>({...p,address:null,kakaoPlaceId:null,lat,lng}))}/>}
      <p aria-live="polite" className="my-2 text-sm text-gray-600">{draft.lat!=null?'핀을 옮기려면 지도를 다시 눌러 주세요.':'지도에서 가고 싶은 곳을 눌러 주세요.'}</p>
      {draft.kakaoPlaceId ? <p className="mb-2 text-base font-medium">{draft.name}</p> :
      <label className="block text-sm">장소 이름<input className="mt-1 w-full rounded-xl bg-navy-50 p-3" placeholder="예: 서울숲 피크닉 자리" maxLength={120} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>}
      <label className="mt-3 block text-sm">메모 <span className="text-xs text-gray-600">(선택)</span>
        <textarea aria-label="장소 메모" rows={2} maxLength={500} placeholder="예: 창가 자리 예약" className="mt-1 block w-full rounded-lg bg-[#E5F0FF] p-3" value={draft.memo ?? ''} onChange={e=>setDraft({...draft,memo:e.target.value})}/>
      </label>
      <button type="button" disabled={!draft.name.trim()} className="mt-3 w-full rounded-lg bg-navy-600 p-3 font-semibold text-white disabled:opacity-40" onClick={save}>{draft.lat==null?'이름만 저장':'이 위치로 저장'}</button>
    </dialog>
  </section>;
}
