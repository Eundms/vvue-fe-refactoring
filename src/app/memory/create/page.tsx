'use client';

import { BottomButton } from '@components/atoms/button/BottomButton';
import FontSelector from '@components/atoms/fontSelector/FontSelector';
import AddButton from '@components/atoms/iconButtons/AddButton';
import RemoveButton from '@components/atoms/iconButtons/RemoveButton';
import LabelInput, { LabelInputPropsType } from '@components/atoms/input/LabelInput';
import { MainWrapper } from '@components/atoms/wrapper/MainWrapper';
import { CreateMemoryProps, createMemoryApi } from 'apis/memoryApi';
import moment from 'moment';
import useSWR from 'swr';
import { getEachScheduleApi } from 'apis/schedulesApi';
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

  const {data: schedule, isLoading} = useSWR(scheduleId > 0 ? ['memory-plan',scheduleId] : null, () => getEachScheduleApi(scheduleId));
  if (isLoading) return <p className="p-4">일정을 불러오고 있어요.</p>;
  if (!schedule?.id) return <p className="p-4">일정을 확인해 주세요.</p>;
  return <MemoryForm key={scheduleId + ':' + scheduleDate} scheduleId={scheduleId} scheduleName={schedule.scheduleName} scheduleDate={scheduleDate} places={schedule.plannedPlaces ?? []} />;
}

function placeRow(name = '') {
  return {
    place: {address_name:'', category_group_code:'', category_group_name:'', category_name:'', distance:'', id:'', phone:'', place_name:name, place_url:'', road_address_name:'', x:'', y:''},
    rating:-1, comment:'', placeName:name, pictureIds: [] as number[], pictures:null,
  };
}

function MemoryForm({scheduleId, scheduleName, scheduleDate, places}: {scheduleId:number; scheduleName:string; scheduleDate:string; places:string[]}) {
  const router = useRouter();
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
      toast.error('후기를 남긴 장소의 이름을 입력해 주세요.'); return;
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
  const PlaceMemoryInput: LabelInputPropsType[] = [
    {
      inputType: 'image',
      labelName: '사진',
      inputName: 'pictures',
    },
    {
      inputType: 'rating',
      labelName: '별점',
      inputName: 'rating',
    },
    {
      inputType: 'textarea',
      labelName: '후기',
      inputName: 'comment',
    },
  ];
  const UserMemoryInput: LabelInputPropsType[] = [
    {
      inputType: 'image',
      labelName: '추억 한 컷',
      inputName: 'picture',
      inputStyle: 'user',
    },
    {
      inputType: 'textarea',
      labelName: '추억 한 마디',
      inputName: 'comment',
      inputStyle: 'user',
    },
  ];
  return (
    <div className='vvue-scroll h-full'>
      <form onSubmit={saveHandler} id='createMemory'>
        {component}
        <div className=' w-100 flex flex-col justify-center items-stretch gap-8 p-4 pb-16'>
          <div className='w-full'>
            <div className='mb-4'>
              <FontSelector fontInfo='jua-regular-24px'>오늘의 장소</FontSelector>
            </div>

            <div className='w-full flex flex-col justify-center items-center gap-2'>
              {fields.map((field, index) => {
                return (
                  <MainWrapper primary round='all' key={field.id}>
                    <RemoveButton type="button" onClick={() => remove(index)} />
                    <label className="block w-full px-3">장소
                      <input aria-label={`방문 장소 ${index+1}`} maxLength={120} className="mt-1 w-full rounded-lg bg-navy-50 p-2"
                        {...useFormReturn.register(`placeMemories.${index}.placeName`, {onChange: () => useFormReturn.setValue(`placeMemories.${index}.place`,placeRow().place)})}/>
                    </label>
                    {typeof window !== 'undefined' && window.kakao?.maps?.services && <button type="button" onClick={() => openPopup(<SearchPlace idx={index} useForm={useFormReturn} closePopup={closePopup}/>)}>지도에서 장소 찾기</button>}
                    {PlaceMemoryInput.map((d) => (
                      <LabelInput
                        {...d}
                        inputName={`placeMemories.${index}.${d.inputName}`}
                        useForm={useFormReturn}
                        key={`${field.id} ${d.inputName}`}
                        isRequired={d.isRequired}
                        registerOptions={d.registerOptions}
                        idx={index}
                      />
                    ))}
                  </MainWrapper>
                );
              })}
              <AddButton
                onClick={() => {
                  append(placeRow());
                }}
              />
            </div>
          </div>
          <div className='w-full'>
            <div className='mb-4'>
              <FontSelector fontInfo='jua-regular-24px'>소감</FontSelector>
            </div>
            <MainWrapper primary round='all'>
              {UserMemoryInput.map((d) => (
                <LabelInput
                  {...d}
                  inputName={d.inputName}
                  useForm={useFormReturn}
                  key={d.inputName}
                  isRequired={d.isRequired}
                  registerOptions={d.registerOptions}
                />
              ))}
            </MainWrapper>
          </div>
        </div>
      </form>
      <BottomButton form='createMemory' type='submit' onClick={() => {}} label={'저장하기'} />
    </div>
  );
}
