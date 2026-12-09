'use client';
import { ActionLink, ActionButton } from '@components/atoms/button/ActionButton';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import MemoryLetter, {type Letter} from '@components/memory/MemoryLetter';
import {IoLockClosedOutline, IoChevronForward, IoLocationOutline, IoSearchOutline} from 'react-icons/io5';
import {addressRegion, useVisitRegions, type MapPlace} from './visitRegions';
import SelectField from '@components/atoms/input/SelectField';
import LinkKakaoPlace, {type LinkSource} from './LinkKakaoPlace';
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
  linkedSources?: LinkSource[];
  place: MapPlace;
  memoryAtPlaceDtos: {letterSender?:string; memoryId: number; scheduleName: string; scheduleDate: string; placePictures: PictureProps[]; visitCover?: PictureProps; reviews?: Review[]}[];
}
export interface MapResponse {participants: Participant[]; placeMemories: Visit[]}
const fetchPlaces = () => api.get<MapResponse>('/memory-place');
export default function MemoryMap({loadPlaces = fetchPlaces}: {
  loadPlaces?: () => Promise<{status: number; data: MapResponse}>;
}) {
  const [refresh,setRefresh] = useState(0);
  const [linkedId,setLinkedId] = useState('');
  const [letter,setLetter]=useState<Letter>();
  const [participants,setParticipants] = useState<Participant[]>([]);
  const [visits,setVisits] = useState<Visit[]>([]);
  const [status,setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const mapsStatus = useKakaoMaps();
  const ready = mapsStatus === 'ready';
  const [editingSource,setEditingSource] = useState<string>();
  const [selected,select] = useState<Visit>();
  const [map,setMap] = useState<kakao.maps.Map>();
  const [query,setQuery] = useState('');
  const [province,setProvince] = useState('');
  const [district,setDistrict] = useState('');
  const resolvedRegions = useVisitRegions(visits,ready);
  const regionFor = (v:Visit) => addressRegion(v.place) ?? resolvedRegions[v.place.id];
  const provinceOptions = Array.from(new Set(visits.map(v=>regionFor(v)?.province ?? '지역 미확인'))).sort();
  const districts = visits.filter(v=>regionFor(v)?.province===province).map(v=>regionFor(v)?.district).filter((d): d is string => !!d);
  const districtOptions = Array.from(new Set(districts)).sort();
  const filtered = useMemo(()=>{
    const term=query.replace(/\s+/g,'').toLocaleLowerCase();
    return visits.filter(v=>{
      const region=addressRegion(v.place) ?? resolvedRegions[v.place.id];
      return v.place.placeName.replace(/\s+/g,'').toLocaleLowerCase().includes(term)
        && (!province || (region?.province ?? '지역 미확인')===province)
        && (!district || region?.district===district);
    });
  },[visits,query,province,district,resolvedRegions]);
  const mappedVisits = useMemo(()=>filtered.filter(v=>v.place.x!=null && v.place.y!=null),[filtered]);
  function open(visit:Visit) {
    setEditingSource(undefined);
    select(visit);
  }
  useEffect(()=>{
    if (!map) return;
    const points = mappedVisits
      .map(v=>new kakao.maps.LatLng(Number(v.place.y),Number(v.place.x)));
    if (points.length === 1) map.setCenter(points[0]);
    if (points.length > 1) {
      const bounds=new kakao.maps.LatLngBounds();
      points.forEach(p=>bounds.extend(p));
      map.setBounds(bounds,70,45,40,45);
    }
  },[map,mappedVisits]);
  useEffect(() => {
    let live = true;
    loadPlaces().then(res => {
      if (!live) return;
      if (res.status !== 200) {setStatus('error'); return;}
      setParticipants(res.data.participants ?? []);
      const places:Visit[] = res.data.placeMemories;
      // Visit records within each place already arrive newest first.
      setVisits(places.slice().sort((a,b)=>
        b.memoryAtPlaceDtos[0].scheduleDate.localeCompare(a.memoryAtPlaceDtos[0].scheduleDate)
        || a.place.placeName.localeCompare(b.place.placeName,'ko') || a.place.id.localeCompare(b.place.id)));

      if (linkedId) select(places.find(v=>v.place.id===linkedId));
      setStatus('loaded');
    }).catch(()=>{if(live)setStatus('error');});
    return () => {live=false;};
  },[loadPlaces,refresh,linkedId]);
  const first = mappedVisits[0] ?? visits.find(v=>v.place.x!=null && v.place.y!=null);
  return <main className={styles.screen + " h-full overflow-auto bg-white p-4"}>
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
    {first && mapsStatus === 'loading' && <div role="status" className={styles.mapPlaceholder}><IoLocationOutline size={30} aria-hidden="true"/><span className="sr-only">지도를 불러오는 중</span></div>}
    {first && ready && <KakaoMap center={{lat:Number(first.place.y),lng:Number(first.place.x)}} onCreate={setMap} style={{height:'var(--map-height)',borderRadius:16}}>
      {mappedVisits.map(v=>{
        const records=v.memoryAtPlaceDtos;
        const photo=records.find(m=>m.placePictures.length)?.placePictures[0] ?? records.find(m=>m.visitCover)?.visitCover;
        return <CustomOverlayMap key={v.place.id} position={{lat:Number(v.place.y),lng:Number(v.place.x)}} yAnchor={1} clickable>
          <button type="button" className={styles.photoPin} aria-label={v.place.placeName+' 추억 열기'} onClick={()=>open(v)}>
            <span className={styles.pinFace}>{records[0].letterSender ? <IoLockClosedOutline aria-label="잠긴 추억"/> : photo ? <StoredImage src={photo.url} alt="" width={56} height={56}/> : v.place.placeName.slice(0,1)}</span>
          </button>
        </CustomOverlayMap>;
      })}
    </KakaoMap>}
    {visits.length>0 && <section className={styles.filters} aria-label="방문 장소 찾기">
      <label className={styles.searchField}><IoSearchOutline aria-hidden="true" size={18}/>
        <input type="search" aria-label="방문한 장소 검색" placeholder="방문한 장소 검색" value={query} onChange={e=>setQuery(e.target.value)}/>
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
      </div>
    </section>}
    {visits.length>0 && filtered.length===0 && <div className="py-10 text-center text-sm"><p role="status">조건에 맞는 방문 장소가 없어요.</p><ActionButton variant="quiet" className="mt-2" onClick={()=>{setQuery('');setProvince('');setDistrict('');}}>전체 장소 보기</ActionButton></div>}
    {filtered.length>0 && <ul aria-label="최근 방문순 장소" className="divide-y divide-gray-100">{filtered.map(v=><li key={v.place.id}>
      <button type="button" className="flex w-full items-center justify-between py-3 text-left" onClick={()=>open(v)}>
        <span><span className="block">{v.place.placeName}</span><span className="block text-xs text-gray-600"><time>{v.memoryAtPlaceDtos[0].scheduleDate}</time>{regionFor(v) && ' · '+[regionFor(v)?.province,regionFor(v)?.district].filter(Boolean).join(' ')}</span></span><span className={styles.recordCount}>추억 {v.memoryAtPlaceDtos.length}개 <IoChevronForward size={14} aria-hidden="true"/></span>
      </button>
    </li>)}</ul>}
    {selected && <PlaceSheet title={editingSource ? '카카오맵 장소 연결' : selected.place.placeName} onClose={() => select(undefined)}>
        {(selected.linkedSources ?? []).filter(source=>!editingSource || source.id===editingSource).map(source =>
          <LinkKakaoPlace key={source.id + ':' + selected.place.id} source={source} onEditing={active=>setEditingSource(active ? source.id : undefined)}
            currentId={selected.place.id.startsWith('-') ? undefined : selected.place.id} onLinked={id=>{
              setEditingSource(undefined); select(undefined); setQuery(''); setProvince(''); setDistrict(''); setLinkedId(id); setRefresh(n=>n+1);
            }}/>)}
        {!editingSource && selected.memoryAtPlaceDtos.map(m=>m.letterSender ? <button className={styles.entryLink} key={m.memoryId}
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
            {m.reviews?.map((review,i)=>{
              const author = participants.find(person=>person.id===review.authorId);
              return <div key={i} className={styles.review} data-own={author?.viewer || undefined}>
                <span className={styles.author}>{author?.nickname ?? review.nickname}</span>
                <p className={styles.bubble}>{review.comment}</p>
              </div>;
            })}
            {participants.filter(person=>!m.reviews?.some(r=>r.authorId===person.id)).map(person=>
              <div key={person.id} className={styles.review} data-own={person.viewer || undefined}>
                <span className={styles.author}>{person.nickname}</span>
                <span className={styles.pending}>이곳에서의 추억을 아직 남기지 않았어요.</span>
              </div>
            )}
          </div>
        </article>)}
    </PlaceSheet>}
  </main>;
}
