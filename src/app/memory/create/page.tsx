'use client';

import FontSelector from '@components/atoms/fontSelector/FontSelector';
import AddButton from '@components/atoms/iconButtons/AddButton';
import RemoveButton from '@components/atoms/iconButtons/RemoveButton';
import LabelInput from '@components/atoms/input/LabelInput';
import {MemoryCommentInput, MemoryForm} from '@components/memory/MemoryForm';
import { MainWrapper } from '@components/atoms/wrapper/MainWrapper';
import { CreateMemoryProps, createMemoryApi } from 'apis/memoryApi';
import moment from 'moment';
import { IoMapOutline } from 'react-icons/io5';
import { useKakaoMaps } from 'context/KakaoMapsProvider';
import useSWR from 'swr';
import { PlannedStop, stopsFor, getEachScheduleApi } from 'apis/schedulesApi';
import SearchPlace from '@components/atoms/input/SearchPlaceKakao';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm, useFieldArray } from 'react-hook-form';
import { toast } from 'react-toastify';
import useBottomSheet from 'utils/useBottomSheet';
export type PlaceType = {
  address_name: string;
  category_group_code: string;
  category_group_name: string;
  category_name: string;
  distance: string;
  id: string;
  phone: string;
  place_name: string;
  place_url: string;
  road_address_name: string;
  x: string;
  y: string;
  pictures: FileList;
  pictureIds: number[];
};
export type FormValuesType = {
  placeMemories: PlaceMemoriesType[];
  comment: string;
};
export type PlaceMemoriesType = {
  place: PlaceType | never;
  rating: number;
  comment: string;
  placeName: string;
  picture: File;
  pictureId: number;
};
export default function CreateMemoryPage() {
  const searchParams = useSearchParams();
  const scheduleId = Number(searchParams.get('scheduleId'));
  const scheduleDate = searchParams.get('scheduleDate') ?? moment().format('YYYY-MM-DD');

  const {data: schedule, isLoading} = useSWR(scheduleId > 0 ? ['memory-plan',scheduleId,scheduleDate] : null, () => getEachScheduleApi(scheduleId,scheduleDate));
  if (isLoading) return <p className="p-4">일정을 불러오고 있어요.</p>;
  if (!schedule?.id) return <p className="p-4">일정을 확인해 주세요.</p>;
  return <CreateMemoryForm key={scheduleId + ':' + scheduleDate} scheduleId={scheduleId} scheduleName={schedule.scheduleName} scheduleDate={scheduleDate} places={stopsFor(schedule)} />;
}

function placeRow({name, lat, lng}: PlannedStop = {name:''}) {
  return {
    place: {address_name:'', category_group_code:'', category_group_name:'', category_name:'', distance:'', id:'', phone:'', place_name:name, place_url:'', road_address_name:'', x:lng?.toString() ?? '', y:lat?.toString() ?? ''},
    rating:-1, comment:'', placeName:name, pictureIds: [] as number[], pictures:null,
  };
}

function CreateMemoryForm({scheduleId, scheduleName, scheduleDate, places}: {scheduleId:number; scheduleName:string; scheduleDate:string; places:PlannedStop[]}) {
  const router = useRouter();
  const mapsReady = useKakaoMaps() === 'ready';
  const useFormReturn = useForm({defaultValues: {
    placeMemories: places.length ? places.map(placeRow) : [placeRow()],
    comment:'', pictureId:-1, picture:null,
  }});
  // const scheduleId = 1;
  const { control, handleSubmit } = useFormReturn;
  const { fields, append, remove } = useFieldArray({
    name: 'placeMemories',
    control,
  });
  const successNotify = () => toast('추억 작성이 완료되었습니다.');
  const failNotify = () => toast('추억 작성에 실패했습니다.');
  const saveHandler = handleSubmit(async (d) => {
    console.log(d);

    const data: CreateMemoryProps = {
      comment: d.comment,
      pictureId: d.pictureId,
      placeMemories: [],
      scheduleId: scheduleId,
      scheduleName: scheduleName,
      scheduleDate: scheduleDate
    };
    if (d.placeMemories.some(row => !row.placeName.trim() && (row.comment || row.pictureIds.length || row.rating >= 0))) {
      toast.error('추억을 남긴 장소의 이름을 입력해 주세요.'); return;
    }
    d.placeMemories.filter(row => row.placeName.trim()).forEach((place) => {
      data.placeMemories.push({
        comment: place.comment,
        pictureIds: place.pictureIds as number[],
        place: {...place.place, place_name: place.placeName.trim()},
        rating: place.rating,
      });
    });
    console.log(data);
    const res = await createMemoryApi(data);
    console.log(res);
    if (res.status === 200) {
      successNotify();
      router.replace(`/memory/${res.data.memoryId}`);
    } else {
      failNotify();
    }
  });
  const { openPopup, closePopup, component } = useBottomSheet();
  return <MemoryForm
    id="createMemory"
    onSubmit={saveHandler}
    overlay={component}
    places={<>
      {fields.map((field, index) => {
        return (
          <MainWrapper primary round='all' key={field.id}>
            <RemoveButton type="button" aria-label={`방문 장소 ${index + 1} 빼기`} onClick={() => remove(index)} />
            <div className="w-full rounded-lg bg-white p-3">
              <div className="flex flex-wrap items-center gap-x-3">
                <label htmlFor={field.id + '-name'}>
                  <FontSelector fontInfo="jua-regular-16px">장소</FontSelector>
                </label>
                {mapsReady && (
                  <button type="button" className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-navy-700 hover:bg-navy-50 focus-visible:ring-2 focus-visible:ring-navy-400"
                    onClick={() => openPopup(<SearchPlace idx={index} useForm={useFormReturn} closePopup={closePopup}/>)}>
                    <IoMapOutline size={16} aria-hidden="true" />지도에서 장소 찾기
                  </button>
                )}
              </div>
              <input id={field.id + '-name'} aria-label={`방문 장소 ${index + 1}`} maxLength={120}
                placeholder="장소 이름" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-base text-slate-900 focus:border-navy-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy-100"
                {...useFormReturn.register(`placeMemories.${index}.placeName`, {onChange: () => useFormReturn.setValue(`placeMemories.${index}.place`,placeRow().place)})}/>
            </div>
            <LabelInput inputType="image" labelName="사진" panelRound="all"
              inputName={`placeMemories.${index}.pictures`} useForm={useFormReturn} idx={index} />
            <LabelInput inputType="rating" labelName="별점" panelRound="all"
              inputName={`placeMemories.${index}.rating`} useForm={useFormReturn} idx={index} />
            <MemoryCommentInput kind="place" id={field.id + '-comment'}
              inputName={`placeMemories.${index}.comment`} form={useFormReturn} />
          </MainWrapper>
        );
      })}
      <AddButton onClick={() => append(placeRow())} />
    </>}
    day={<>
      <LabelInput inputType="image" labelName="이날의 대표 사진" inputStyle="user"
        inputName="picture" useForm={useFormReturn} />
      <MemoryCommentInput kind="day" id="create-memory-day-comment" inputName="comment" form={useFormReturn} />
    </>}
  />;
}
