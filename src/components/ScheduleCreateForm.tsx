'use client';

import ScheduleOptions, {useScheduleOptions} from '@components/ScheduleOptions';
import React, { useState } from 'react';
import { InputItem } from '@components/atoms/item/InputItem';
import { PlannedStop } from 'apis/schedulesApi';
import PlannedPlaceInputs from '@components/PlannedPlaceInputs';
import { DateItem } from '@components/atoms/item/DateItem';
import { BottomButton } from '@components/atoms/button/BottomButton';
import moment from 'moment';
import { createScheduleApi, NewScheduleProps } from 'apis/schedulesApi';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';

interface Draft {date?: string; name?: string; places?: PlannedStop[]; onSaved?: (date: string) => void}
export default function ScheduleCreateForm({date, name = '', places: initialPlaces = [], onSaved}: Draft) {
  const router = useRouter();


  // 일정명 입력 값
  const options = useScheduleOptions();
  const [inputValue, setInputValue] = useState<string>(name);
  // 날짜 입력 값
  const [value, setValue] = useState(date ?? new Date());
  const selectedDate = moment(value).format('YYYY-MM-DD');
  // 반복 유무 입력 값
  const [nowRepeat, setNowRepeat] = useState('NONREPEAT');
  const [places, setPlaces] = useState<PlannedStop[]>(initialPlaces);

  // 일정명 입력 함수
  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(event.target.value);
  };

  // 날짜 선택 합수
  function handleDateChange(date: Date) {
    setValue(date);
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

  const successNotify = () => toast('일정 등록이 완료되었습니다.');
  const failNotify = () => toast('일정 등록에 실패했습니다.');

  // 입력 값 저장
  const handleSaveInput = async () => {
    if (options.error) return;
    const data: NewScheduleProps = {
      ...options.fields,
      repeatCycle: nowRepeat,
      scheduleDate: selectedDate,
      scheduleName: inputValue,
      plannedStops: places,
    };
    console.log(data);

    const response = await createScheduleApi(data);
    if (response.status === 200) {
      successNotify();
      console.log('일정 저장 완료', response);
      console.log('Save');
      // 뒤로 가기
      if (onSaved) onSaved(selectedDate);
      else router.back();

    } else {
      failNotify();
    }
  };

  return (
    <div className='h-full overflow-y-auto pb-20'>
      <div className='mx-[8px]'>
        <InputItem value={inputValue} onChange={handleInputChange} inputType='INPUT'>
          일정명
        </InputItem>

        <ScheduleOptions options={options}>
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
        <PlannedPlaceInputs places={places} onChange={setPlaces} />
      </div>

      <BottomButton onClick={handleSaveInput} label='저장하기' />
    </div>
  );
}
