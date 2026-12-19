'use client';

import SettingSwitch from '@components/settings/SettingSwitch';
import FontSelector from '@components/atoms/fontSelector/FontSelector';
import AddButton from '@components/atoms/iconButtons/AddButton';
import RemoveButton from '@components/atoms/iconButtons/RemoveButton';
import LabelInput from '@components/atoms/input/LabelInput';
import {MemoryCommentInput, MemoryForm} from '@components/memory/MemoryForm';
import { MainWrapper } from '@components/atoms/wrapper/MainWrapper';
import { type DayMood, type PlaceProps, GetEachMemoryProps, CreatePlaceProps, createMemoryApi, updateMemoryApi } from 'apis/memoryApi';
import {draftTransaction} from './visitDraftStore';
import {useEffect, useRef, useState} from 'react';
import {previewPalette,uploadMemoryPhotos} from './photoUpload';
import {ActionButton, ActionLink} from '@components/atoms/button/ActionButton';
import {uploadImageApi} from 'apis/pictureApi';
import MemoryPhotos, {DraftPhoto} from './MemoryPhotos';
import { IoMapOutline } from 'react-icons/io5';
import { useKakaoMaps } from 'context/KakaoMapsProvider';
import {useSWRConfig} from 'swr';
import { PlannedStop } from 'apis/schedulesApi';
import SearchPlace from '@components/atoms/input/SearchPlaceKakao';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm, useFieldArray } from 'react-hook-form';
import { toast } from 'react-toastify';
import useBottomSheet from 'utils/useBottomSheet';
function placeRow({name, lat, lng, address, kakaoPlaceId}: PlannedStop = {name:''}) {
  return {
    place: {address_name:address ?? '', category_group_code:'', category_group_name:'', category_name:'', distance:'', id:kakaoPlaceId ?? '', phone:'', place_name:name, place_url:'', road_address_name:'', x:lng?.toString() ?? '', y:lat?.toString() ?? ''},
    entryId:undefined as number | undefined, rating:-1, comment:'', placeName:name, photos: [] as DraftPhoto[],
  };
}

export interface MemoryDraft {
  placeMemories:ReturnType<typeof placeRow>[];
  cover:DraftPhoto[];
  comment:string;
  mood?:DayMood | null;
  together:boolean;
}
export interface DraftSession {key:string; db:IDBDatabase; restored?:MemoryDraft}

function sharedRow(place:PlaceProps) {
  return {
      ...placeRow({name:place.placeName}),
      place:{...placeRow().place, id:place.id, place_name:place.placeName,
        address_name:place.addressName, road_address_name:place.roadAddressName, category_group_code:place.categoryGroupCode,
        category_group_name:place.categoryGroupName, category_name:place.categoryName, place_url:place.placeUrl,
        phone:place.phone, x:place.x ?? '', y:place.y ?? ''},
    };
}

export default function MemoryEditor({selectedPlace, occurrenceId, scheduleId, scheduleName, scheduleDate, places = [], memory, viewerId, firstWriter, draftSession}: {
  selectedPlace?:PlaceProps; occurrenceId?:number | null; firstWriter?:boolean; draftSession?:DraftSession | null; scheduleId:number; scheduleName:string; scheduleDate:string; places?:PlannedStop[]; memory?:GetEachMemoryProps; viewerId?:number;
}) {
  const [draftStatus,setDraftStatus] = useState(draftSession?.restored
    ? '이 기기에 저장한 초안을 불러왔어요.' : '작성 중인 사진과 글은 이 기기에 임시저장돼요.');
  const published=useRef(false);
  const router = useRouter();
  const {mutate} = useSWRConfig();
  const uploaded = useRef(new WeakMap<File, number>());
  const mapsReady = useKakaoMaps() === 'ready';
  const own = memory?.userMemories.find(row => row.user.id === viewerId);
  const rows = memory?.placeMemories.flatMap(({place, comments}) => {
    const ownEntries = comments.filter(entry => entry.user.id === viewerId);
    const row = sharedRow(place);
    if (!ownEntries.length) return [row];
    return ownEntries.map(entry => ({
      ...row, entryId:entry.id, rating:entry.rating, comment:entry.comment ?? '',
      photos:entry.pictures as DraftPhoto[],
    }));
  });
  const targetId = useSearchParams().get('place');
  const restored = draftSession?.restored;
  const initialRows = [...(restored?.placeMemories ?? rows ?? places.map(placeRow))];
  if (selectedPlace && !initialRows.some(row => row.place.id === selectedPlace.id)) {
    const match = initialRows.findIndex(row => !row.place.id && selectedPlace.id.startsWith('-') &&
      row.placeName.trim() === selectedPlace.placeName && (row.place.x || '') === (selectedPlace.x || '') &&
      (row.place.y || '') === (selectedPlace.y || ''));
    const shared = sharedRow(selectedPlace);
    if (match < 0) initialRows.push(shared);
    else initialRows[match] = {...initialRows[match], place:shared.place};
  }
  const useFormReturn = useForm<MemoryDraft>({defaultValues:{
    mood:own?.mood ?? null, together:false, comment:own?.comment ?? '', cover:(own?.picture ? [own.picture] : []) as DraftPhoto[],
    ...restored, placeMemories:initialRows.length || memory || restored ? initialRows : [placeRow()],
  }});
  const [saveLabel, setSaveLabel] = useState('저장하기');
  const { control, handleSubmit } = useFormReturn;
  const { fields, append, remove } = useFieldArray({
    name: 'placeMemories',
    control,
  });
  const targetField = fields.find(field => field.place.id === targetId)?.id;
  useEffect(() => {
    if (!targetField) return;
    const frame = requestAnimationFrame(() =>
      document.getElementById(targetField + '-place')?.scrollIntoView({block:'start'}));
    return () => cancelAnimationFrame(frame);
  }, [targetField]);
  const together=useFormReturn.watch('together');
  const {watch,getValues}=useFormReturn;
  useEffect(()=>{
    if (!draftSession) return;
    let active=true;
    let lastWrite=0;
    const subscription=watch((_values,event)=>{
      if (published.current || !event.name) return;
      const revision=++lastWrite;
      const values=getValues();
      setDraftStatus('임시저장 중…');
      void draftTransaction(draftSession.db,'readwrite',store=>store.put(values,draftSession.key)).then(()=>{
        if(active && revision===lastWrite) setDraftStatus('이 기기에 임시저장했어요.');
      }).catch(()=>{
        if(active && revision===lastWrite) setDraftStatus('기기에 임시저장하지 못했어요. 화면을 닫기 전에 저장해 주세요.');
      });
    });
    return ()=>{active=false;subscription.unsubscribe();};
  },[draftSession,watch,getValues]);
  const saving = useRef(false);
  const saveHandler = handleSubmit(async draft => {
    if (saving.current) return;
    if (firstWriter && together && !draft.comment.trim()) { toast.error("함께 읽을 한마디를 남겨 주세요."); return; }
    const rows = draft.placeMemories.filter(row => row.comment.trim() || row.photos.length || row.rating > 0);
    if (!draft.mood && !draft.cover.length && !draft.comment.trim() && !rows.length) {
      toast.error('기분이나 한마디, 사진 또는 장소별 기록을 남겨 주세요.'); return;
    }
    if (rows.some(row => !row.placeName.trim())) {
      toast.error('추억을 남긴 장소의 이름을 입력해 주세요.'); return;
    }
    saving.current = true;
    try {
      const photoId = await uploadMemoryPhotos([...draft.cover, ...rows.flatMap(row => row.photos)], uploaded.current,
        async file => {
          const res = await uploadImageApi(file, 'MARRIED_RELATED');
          const id = res.data?.pictureId;
          if (res.status !== 200 || !Number.isSafeInteger(id)) throw new Error('upload');
          return id;
        }, (done, total) => setSaveLabel(done < total ? `사진 올리는 중 · ${done}/${total}` : '추억 저장 중'));
      const pictureId = draft.cover.length ? photoId(draft.cover[0]) : null;
      const placeMemories = rows.map(row => ({entryId:row.entryId, rating:row.rating, comment:row.comment,
        pictureIds:row.photos.map(photoId), // Named places get their couple-scoped ID from the server.
        place:{...row.place, id:row.place.id?.startsWith('-') ? '' : row.place.id, place_name:row.placeName.trim()} as CreatePlaceProps}));
      const data = {mood:draft.mood ?? ('NONE' as const), comment:draft.comment, pictureId, placeMemories};
      const result = memory ? await updateMemoryApi(memory.id, data)
        : await createMemoryApi({...data, occurrenceId, scheduleId, scheduleName, scheduleDate, together:firstWriter && together,
          previewPalette:firstWriter && together ? await previewPalette(draft.cover[0] ?? rows.flatMap(r=>r.photos)[0]) : undefined});
      if (result.status !== 200) throw new Error('save');
      const id = memory?.id ?? result.data.memoryId;
      published.current=true;
      if (draftSession) {
        try { await draftTransaction(draftSession.db,'readwrite',store=>store.delete(draftSession.key)); }
        catch { toast.warn('추억은 저장했지만 이 기기의 초안을 지우지 못했어요.'); }
      }
      await mutate(String(id));
      toast.success(memory ? '추억을 수정했어요.' : '추억을 작성했어요.');
      router.replace('/memory/' + id);
    } catch {
      toast.error('추억을 저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      setSaveLabel('저장하기');
      saving.current = false;
    }
  });
  const { openPopup, closePopup, component } = useBottomSheet();
  return <MemoryForm
    id={memory ? "editMemory" : "createMemory"}
    disabled={useFormReturn.formState.isSubmitting}
    saveLabel={saveLabel}
    onSubmit={saveHandler}
    overlay={component}
    feedback={(firstWriter || draftSession !== undefined) && <div className="space-y-3">
      {firstWriter && <div className="rounded-lg border border-gray-300 bg-white p-3">
        <SettingSwitch label="둘 다 쓰고 열어보기" checked={together} onChange={v=>useFormReturn.setValue('together',v)} />
        <p className="text-sm text-gray-700">{together?'상대도 한 줄 남기면 서로의 글이 열려요.':'저장하면 상대가 바로 읽을 수 있어요.'}</p>
      </div>}
      {draftSession !== undefined && <p role="status" className="text-sm text-gray-600">
        {draftSession ? draftStatus : '이 기기에서는 임시저장을 사용할 수 없어요.'}
      </p>}
    </div>}
    cancel={memory && !useFormReturn.formState.isSubmitting &&
      <ActionLink variant="quiet" href={'/memory/' + memory.id} replace className="shrink-0">취소</ActionLink>}
    places={<fieldset className="contents" disabled={useFormReturn.formState.isSubmitting}>
      {fields.map((field, index) => {
        return (
          <MainWrapper primary round='all' key={field.id}>
            <RemoveButton type="button" aria-label={`방문 장소 ${index + 1} 빼기`} onClick={() => remove(index)} />
            <div id={field.id + '-place'} className="w-full scroll-mt-4 rounded-lg bg-white p-3">
              <div className="flex flex-wrap items-center gap-x-3">
                <label htmlFor={field.id + '-name'}>
                  <FontSelector variant="label">장소</FontSelector>
                </label>
                {targetField === field.id && <span className="text-sm text-navy-600">내 추억 남기기</span>}
                {mapsReady && (
                  <ActionButton variant="quiet" type="button"
                    onClick={() => openPopup(<SearchPlace idx={index} useForm={useFormReturn} closePopup={closePopup}/>)}>
                    <IoMapOutline size={16} aria-hidden="true" />지도에서 장소 찾기
                  </ActionButton>
                )}
              </div>
              <input id={field.id + '-name'} aria-label={`방문 장소 ${index + 1}`} maxLength={120}
                placeholder="장소 이름" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-base text-slate-900 focus:border-navy-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy-100"
                {...useFormReturn.register(`placeMemories.${index}.placeName`, {onChange: () => useFormReturn.setValue(`placeMemories.${index}.place`,placeRow().place)})}/>
              {useFormReturn.watch(`placeMemories.${index}.place.address_name`) && <small className="mt-1 block text-slate-600">
                {useFormReturn.watch(`placeMemories.${index}.place.address_name`)}
              </small>}
            </div>
            <MemoryPhotos label="사진" limit={5} photos={useFormReturn.watch(`placeMemories.${index}.photos`)}
              onChange={photos => useFormReturn.setValue(`placeMemories.${index}.photos`, photos)}/>
            <LabelInput inputType="rating" labelName="별점" panelRound="all"
              inputName={`placeMemories.${index}.rating`} useForm={useFormReturn} idx={index} />
            <MemoryCommentInput maxLength={255} kind="place" id={field.id + '-comment'}
              inputName={`placeMemories.${index}.comment`} form={useFormReturn} />
          </MainWrapper>
        );
      })}
      <AddButton onClick={() => append(placeRow())} />
    </fieldset>}
    day={<fieldset className="contents" disabled={useFormReturn.formState.isSubmitting}>
      <MemoryPhotos label="이날의 대표 사진" optional limit={1} photos={useFormReturn.watch('cover')}
        onChange={photos => useFormReturn.setValue('cover', photos)}/>
      <MemoryCommentInput maxLength={255} kind="day" id="create-memory-day-comment" inputName="comment" form={useFormReturn} />
    </fieldset>}
  />;
}
