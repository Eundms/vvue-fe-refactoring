'use client';
import { ActionLink, ActionButton } from '@components/atoms/button/ActionButton';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import MemoryLetter, {type Letter} from '@components/memory/MemoryLetter';
import {IoLockClosedOutline, IoChevronForward, IoLocationOutline, IoSearchOutline} from 'react-icons/io5';
import {addressRegion, useVisitRegions, type MapPlace} from './visitRegions';
import SelectField from '@components/atoms/input/SelectField';
import VisitPanel from './VisitPanel';
import PlaceSheet from './PlaceSheet';
import VisitPhotos from './VisitPhotos';
import Image from 'next/image';
import couple from 'assets/defaultMainImg.png';
import styles from './empty-map.module.css';
import { Map as KakaoMap, CustomOverlayMap } from 'react-kakao-maps-sdk';
import api from 'apis';
import StoredImage from '@components/atoms/image/StoredImage';
import type {PictureProps} from 'apis/memoryApi';
import {useKakaoMaps} from 'context/KakaoMapsProvider';

interface Participant {id:number; nickname:string; viewer:boolean}
interface Review {authorId:number; nickname:string; comment:string}

interface Visit {
  place: MapPlace;
  memoryAtPlaceDtos: {letterSender?:string; memoryId: number; scheduleName: string; scheduleDate: string; placePictures: PictureProps[]; visitCover?: PictureProps; reviews?: Review[]}[];
}
export interface MapResponse {participants: Participant[]; placeMemories: Visit[]}
function hasCoordinates({place}:Visit) {
  return !!place.x?.trim() && !!place.y?.trim() && Number.isFinite(Number(place.x)) && Number.isFinite(Number(place.y));
}

function thumbnail({memoryAtPlaceDtos:records,place}:Visit) {
  if (records[0].letterSender) return <IoLockClosedOutline aria-label="잠긴 추억"/>;
  const visible=records.filter(m=>!m.letterSender);
  const photo=visible.find(m=>m.placePictures.length)?.placePictures[0] ?? visible.find(m=>m.visitCover)?.visitCover;
  return photo ? <StoredImage src={photo.url} alt="" width={56} height={56}/> : place.placeName.slice(0,1);
}

const normalize=(text:string)=>text.replace(/\s+/g,'').toLocaleLowerCase();

const fetchPlaces = () => api.get<MapResponse>('/memory-place');
export default function MemoryMap({loadPlaces = fetchPlaces}: {
  loadPlaces?: () => Promise<{status: number; data: MapResponse}>;
}) {
  const [activePin,setActivePin]=useState<string>();
  const [letter,setLetter]=useState<Letter>();
  const [participants,setParticipants] = useState<Participant[]>([]);
  const [visits,setVisits] = useState<Visit[]>([]);
  const [status,setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const mapsStatus = useKakaoMaps();
  const ready = mapsStatus === 'ready';
  const [selected,select] = useState<Visit>();
  const viewport=useRef<HTMLDivElement>(null);
  const [map,setMap] = useState<kakao.maps.Map>();
  const [query,setQuery] = useState('');
  const [province,setProvince] = useState('');
  const [district,setDistrict] = useState('');
  const resolvedRegions = useVisitRegions(visits,ready);
  const regionFor = (v:Visit) => addressRegion(v.place) ?? resolvedRegions[v.place.id];
  const provinceOptions = Array.from(new Set(visits.map(v=>regionFor(v)?.province ?? '지역 미확인'))).sort();
  const districts = visits.filter(v=>regionFor(v)?.province===province).map(v=>regionFor(v)?.district).filter((d): d is string => !!d);
  const districtOptions = Array.from(new Set(districts)).sort();
  const [month,setMonth]=useState('');
  const [frequent,setFrequent]=useState(false);
  const months=useMemo(()=>Array.from(new Set(visits.flatMap(v=>
    v.memoryAtPlaceDtos.map(m=>m.scheduleDate.slice(0,7))))).sort().reverse(),[visits]);
  const filtered=useMemo(()=>{
    const term=normalize(query);
    const matches=visits.flatMap(v=>{
      const region=addressRegion(v.place) ?? resolvedRegions[v.place.id];
      if ((province && (region?.province ?? '지역 미확인')!==province)
          || (district && region?.district!==district)) return [];
      const byName=normalize(v.place.placeName).includes(term);
      const records=v.memoryAtPlaceDtos.filter(m=>m.scheduleDate.startsWith(month) &&
        (byName || (!m.letterSender && (normalize(m.scheduleName).includes(term)
          || m.reviews?.some(r=>normalize(r.comment ?? '').includes(term))))));
      return records.length ? [{...v,memoryAtPlaceDtos:records}] : [];
    });
    return matches.sort((a,b)=>(frequent ? b.memoryAtPlaceDtos.length-a.memoryAtPlaceDtos.length : 0)
      || b.memoryAtPlaceDtos[0].scheduleDate.localeCompare(a.memoryAtPlaceDtos[0].scheduleDate)
      || a.place.placeName.localeCompare(b.place.placeName,'ko'));
  },[visits,query,province,district,resolvedRegions,month,frequent]);
  const mappedVisits = useMemo(()=>filtered.filter(hasCoordinates),[filtered]);
  function open(visit:Visit) {
    setActivePin(visit.place.id);
    select(visit);
  }
  useEffect(()=>{
    if (!map) return;
    const frame=viewport.current;
    if (!frame) return;
    const panel=frame.nextElementSibling;
    // Keep Kakao attribution visible without resizing or recentering the map on drag.
    const liftAttribution=()=>{
      frame.style.setProperty('--panel-offset',(panel?.clientHeight ?? 0)+'px');
    };
    const panelObserver=new ResizeObserver(liftAttribution);
    if(panel) panelObserver.observe(panel);
    liftAttribution();
    const fit=()=>{
      map.relayout();
      // Fit only on map resize or changed results. Dragging the sheet must preserve the user's camera.
      if(frame.clientHeight<145) return;
      // When fully expanded, fit results for the space revealed on lowering the panel.
      const covered=Math.min(panel?.clientHeight ?? 0,frame.clientHeight-145);
      const points = mappedVisits
        .map(v=>new kakao.maps.LatLng(Number(v.place.y),Number(v.place.x)));
      if (points.length === 1) {
        map.setCenter(points[0]);
        map.panBy(0,Math.round(covered/2));
      }
      if (points.length > 1) {
        const bounds=new kakao.maps.LatLngBounds();
        points.forEach(p=>bounds.extend(p));
        map.setBounds(bounds,70,45,40+covered,45);
      }
    };
    const observer=new ResizeObserver(fit);
    observer.observe(frame);
    return ()=>{observer.disconnect();panelObserver.disconnect();};
  },[map,mappedVisits]);
  useEffect(() => {
    let live = true;
    loadPlaces().then(res => {
      if (!live) return;
      if (res.status !== 200) {setStatus('error'); return;}
      setParticipants(res.data.participants ?? []);
      const places:Visit[] = res.data.placeMemories;
      setVisits(places.filter(v=>v.memoryAtPlaceDtos.length));
      setStatus('loaded');
    }).catch(()=>{if(live)setStatus('error');});
    return () => {live=false;};
  },[loadPlaces]);
  const first = mappedVisits[0] ?? visits.find(hasCoordinates);
  const hasMap=!!first && mapsStatus!=='unavailable';
  return <main className={styles.screen + (hasMap?'':' p-4')} data-map={hasMap}>
    {letter && <MemoryLetter letter={letter} close={()=>setLetter(undefined)}/>}
    {status === 'loading' && <div role="status">
      <span className="sr-only">방문 장소를 불러오는 중</span>
      <div aria-hidden="true" className={styles.loadingLayout}>
        <div className={styles.mapPlaceholder}><IoLocationOutline size={30}/></div>
        <div className={styles.filterPlaceholder}><i/><i/></div>
        {[0,1,2].map(row=><div key={row} className={styles.rowPlaceholder}><i/><i/></div>)}
      </div>
    </div>}
    {status === 'error' && <p role="alert">장소를 불러오지 못했어요.</p>}
    {status === 'loaded' && visits.length === 0 && <section className="flex min-h-full flex-col items-center justify-center py-8 text-center">
      <div className={styles.illustration} aria-hidden="true">
        <div className={styles.river} />
        <div className={styles.route} />
        <div className={styles.pin}><Image src={couple} alt="" fill sizes="60px" className={styles.photo} /></div>
      </div>
      <h1 className="mt-6 text-gray-900 vvue-type-title">아직 기록한 장소가 없어요</h1>
      <p className="mt-2 text-sm leading-6 text-gray-600">달력에서 함께한 일정을 골라<br/>장소와 추억을 남겨 보세요.</p>
      <ActionLink variant="secondary" href="/calendar" className="mt-5">달력에서 일정 보기</ActionLink>
    </section>}
    {hasMap && <div ref={viewport} className={styles.viewport}>
      {first && mapsStatus === 'loading' && <div role="status" className={styles.mapPlaceholder}><IoLocationOutline size={30} aria-hidden="true"/><span className="sr-only">지도를 불러오는 중</span></div>}
      {first && ready && <KakaoMap center={{lat:Number(first.place.y),lng:Number(first.place.x)}} onCreate={setMap} style={{height:'100%'}}>
        {mappedVisits.map(v=>{
          const records=v.memoryAtPlaceDtos;
          return <CustomOverlayMap key={v.place.id} position={{lat:Number(v.place.y),lng:Number(v.place.x)}} yAnchor={1} clickable>
            <button type="button" className={styles.photoPin} data-active={v.place.id===(activePin ?? first.place.id)} aria-label={v.place.placeName+' 추억 열기'} onClick={()=>open(v)}>
              <span className={styles.pinFace}>{thumbnail(v)}</span>
              {records.length>1 && <span className={styles.badge}>{records.length}</span>}
            </button>
          </CustomOverlayMap>;
        })}
      </KakaoMap>}
    </div>}
    {visits.length>0 && <VisitPanel hasMap={hasMap}>
      <section className={styles.filters} aria-label="방문 장소 찾기">
        <label className={styles.searchField}><IoSearchOutline aria-hidden="true" size={18}/>
          <input type="search" aria-label="방문한 장소 검색" placeholder="장소나 추억을 검색해 보세요" value={query} onChange={e=>setQuery(e.target.value)}/>
        </label>
        <div className={styles.regionRow}>
          <SelectField compact leadingIcon={<IoLocationOutline size={16}/>} aria-label="시·도" value={province}
            onChange={e=>{setProvince(e.target.value);setDistrict('');}}>
            <option value="">모든 지역</option>{provinceOptions.map(name=><option key={name}>{name}</option>)}
          </SelectField>
          {districtOptions.length>0 && <SelectField compact aria-label="시·군·구" value={district}
            onChange={e=>setDistrict(e.target.value)}>
            <option value="">시·군·구 전체</option>{districtOptions.map(name=><option key={name}>{name}</option>)}
          </SelectField>}
          <SelectField compact aria-label="방문 기간" value={month} onChange={e=>setMonth(e.target.value)}>
            <option value="">전체 기간</option>
            {months.map(m=><option key={m} value={m}>{m.replace('-','년 ')}월</option>)}
          </SelectField>
        </div>
      </section>
      {filtered.length===0 && <div className="py-10 text-center text-sm"><p role="status">조건에 맞는 방문 장소가 없어요.</p><ActionButton variant="quiet" className="mt-2" onClick={()=>{setQuery('');setProvince('');setDistrict('');setMonth('');}}>전체 장소 보기</ActionButton></div>}
      {filtered.length>0 && <>
        <div className={styles.listHead}>
          <strong>함께 다녀온 {filtered.length}곳</strong>
          <select aria-label="장소 정렬" value={frequent?'count':'recent'} onChange={e=>setFrequent(e.target.value==='count')}>
            <option value="recent">최근 방문순</option><option value="count">자주 간 순</option>
          </select>
        </div>
        <ul aria-label={frequent?'자주 간 순 장소':'최근 방문순 장소'} className="divide-y divide-gray-100">
          {filtered.map(v=><li key={v.place.id}>
            <button type="button" className={styles.placeRow} onClick={()=>open(v)}>
              <span className={styles.thumb}>{thumbnail(v)}</span>
              <span className="min-w-0 grow"><strong className="block truncate">{v.place.placeName}</strong>
                <small>{regionFor(v) && [regionFor(v)?.province,regionFor(v)?.district].filter(Boolean).join(' ')+' · '}
                  <time>{v.memoryAtPlaceDtos[0].scheduleDate}</time>
                </small>
              </span>
              <span className={styles.recordCount}>{v.memoryAtPlaceDtos.length}번 방문 <IoChevronForward size={14} aria-hidden="true"/></span>
            </button>
          </li>)}
        </ul>
      </>}
    </VisitPanel>}
    {selected && <PlaceSheet title={selected.place.placeName}
        subtitle={[regionFor(selected)?.province,regionFor(selected)?.district].filter(Boolean).join(' ')+
          (regionFor(selected)?' · ':'')+'함께 '+selected.memoryAtPlaceDtos.length+'번 방문'} onClose={() => select(undefined)}>
        {selected.memoryAtPlaceDtos.map(m=>m.letterSender ? <button className={styles.entry+" "+styles.entryLink} key={m.memoryId}
          onClick={()=>setLetter({id:m.memoryId,title:m.scheduleName,date:m.scheduleDate,sender:m.letterSender!})}>
          <span><time>{m.scheduleDate}</time> {m.scheduleName}</span><IoLockClosedOutline aria-label="잠긴 추억 열기"/>
        </button> : <article key={m.memoryId} className={styles.entry}>
          <Link className={styles.entryLink} href={'/memory/'+m.memoryId} aria-label={m.scheduleDate+' '+m.scheduleName+' 추억 열기'}>
            <div><time dateTime={m.scheduleDate}>{m.scheduleDate}</time><h3>{m.scheduleName}</h3></div>
            <IoChevronForward aria-hidden="true" size={19}/>
          </Link>
          {m.placePictures.length>0 ? <VisitPhotos photos={m.placePictures} place={selected.place.placeName}/>
            : m.visitCover && <figure><StoredImage src={m.visitCover.url} alt={m.scheduleName+' 대표 사진'} width={160} height={160}/><figcaption>이날의 대표 사진</figcaption></figure>}
          <div className={styles.thread} role="group" aria-label="이곳에서 남긴 두 사람의 추억">
            {m.reviews?.filter(r=>r.comment?.trim()).map((review,i)=>{
              const author = participants.find(person=>person.id===review.authorId);
              return <div key={i} className={styles.review} data-own={author?.viewer || undefined}>
                <span className={styles.author}>{author?.nickname ?? review.nickname}</span>
                <p className={styles.bubble}>{review.comment}</p>
              </div>;
            })}
          </div>
        </article>)}
    </PlaceSheet>}
  </main>;
}
