// 각 일정의 수정 페이지
'use client';

import {getUserInfoApi} from 'apis/userApi';
import Loading from '@components/atoms/loading/Loading';
import ScheduleUnavailable from '@components/ScheduleUnavailable';
import ScheduleOptions, {useScheduleOptions} from '@components/ScheduleOptions';
import React, { useEffect, useState } from 'react';
import { InputItem } from '@components/atoms/item/InputItem';
import { PlannedStop, stopsFor } from 'apis/schedulesApi';
import PlannedPlaceInputs from '@components/PlannedPlaceInputs';
import { DateItem } from '@components/atoms/item/DateItem';
import { BottomButton } from '@components/atoms/button/BottomButton';
import moment from 'moment';
import { toast } from 'react-toastify';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { getEachScheduleApi } from 'apis/schedulesApi';
import { updateVisitPlaces, updateScheduleApi, NewScheduleProps } from 'apis/schedulesApi';

export default function DDayCreate() {
  // 일정명 입력 값
  const options = useScheduleOptions();
  const [inputValue, setInputValue] = useState<string>('');
  // 날짜 입력 값
  const [value, setValue] = useState(moment(new Date()).format('YYYY-MM-DD'));
  // 반복 유무 입력 값
  const [nowRepeat, setNowRepeat] = useState('NONREPEAT');
  const [places, setPlaces] = useState<PlannedStop[]>([]);

  const [unavailable,setUnavailable] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const id = pathname.split('/')[2];
  const scheduleId = Number(id);
  const date = useSearchParams().get('date');
  const visit = Boolean(date);

  useEffect(() => {
    let active = true;
    setLoaded(false);
    setUnavailable(false);
    const fetchData = async (scheduleId: number) => {
      const response = await getEachScheduleApi(scheduleId, date);
      if (!active) return;
      console.log(response);

      if (!response?.id) { setUnavailable(true); return; }
      if (date && response.repeatCycle === 'NONREPEAT') {
        router.replace(`/d-day/${scheduleId}/edit`);
        return;
      }
      if (response.personalOwnerId != null) {
        const viewer = await getUserInfoApi();
        if (!active) return;
        if (viewer.data.id !== response.personalOwnerId) { setUnavailable(true); return; }
      }
      options.load(response);
      setInputValue(response.scheduleName);
      setValue(response.scheduleDate);
      setPlaces(stopsFor(response));
      setLoaded(true);
      setNowRepeat(response.repeatCycle);
    };

    void fetchData(scheduleId).catch(()=>{ if (active) setUnavailable(true); });
    return () => { active = false; };
  }, [scheduleId, date, attempt, router]);

  // 일정명 입력 함수
  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(event.target.value);
  };

  // 날짜 선택 합수
  function handleDateChange(date: Date) {
    setValue(moment(date).format('YYYY-MM-DD'));
  }

  // 반복 유무 입력 합수
  // 반복 없음
  const handleChooseNo = () => {
    setNowRepeat('NONREPEAT');
    console.log('NONREPEAT');
  };

  // 매달 반복
  const handleChooseMonthly = () => {
    setNowRepeat('MONTHLY');
    console.log('MONTHLY');
  };

  // 매년 반복
  const handleChooseAnnual = () => {
    setNowRepeat('YEARLY');
    console.log('YEARLY');
  };

  // 입력 값 수정
  const handleSaveInput = async () => {
    if (!visit && options.error) return;
    const data: NewScheduleProps = {
      ...options.fields,
      repeatCycle: nowRepeat,
      scheduleDate: value,
      scheduleName: inputValue,
      plannedStops: nowRepeat === 'NONREPEAT' ? places : undefined,
    };
    console.log('data: ', data);

    const response = visit && date ? await updateVisitPlaces(scheduleId, date, places) : await updateScheduleApi(scheduleId, data);
    if (response.status !== 200) { toast.error('일정을 수정하지 못했어요.'); return; }
    window.location.replace(`/d-day/${scheduleId}${visit ? '?date='+encodeURIComponent(date!) : ''}`);

  };

  if (unavailable) return <ScheduleUnavailable date={date} retry={()=>setAttempt(n=>n+1)} />;
  if (!loaded) return <Loading label="일정을 불러오는 중이에요." />;
  return (
    <div className='h-full overflow-y-auto pb-20'>
      <div className='mx-[8px]'>
        {visit ? <header className="bg-white px-3 py-4">
          <div><strong>{inputValue}</strong><p className="text-sm text-gray-600">{date} 방문 계획</p></div>
        </header> : <>
        <InputItem value={inputValue} onChange={handleInputChange} inputType='INPUT'>
          일정명
        </InputItem>

        <ScheduleOptions options={options} edit>
          <DateItem value={value} handleDateChange={handleDateChange}>날짜</DateItem>
        </ScheduleOptions>

        <InputItem
          nowRepeat={nowRepeat}
          handleChooseNo={handleChooseNo}
          handleChooseMonthly={handleChooseMonthly}
          handleChooseAnnual={handleChooseAnnual}
          inputType='REPEAT'
        >
          반복
        </InputItem>
        </>}
        {(visit || nowRepeat === 'NONREPEAT') && <PlannedPlaceInputs places={places} onChange={setPlaces} />}
      </div>

      <BottomButton onClick={handleSaveInput} label={visit ? '이날 장소 저장' : '저장하기'} />
    </div>
  );
}
