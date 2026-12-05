import {type FormEventHandler, type ReactNode} from 'react';
import {type UseFormReturn} from 'react-hook-form';
import {BottomButton} from '@components/atoms/button/BottomButton';
import FontSelector from '@components/atoms/fontSelector/FontSelector';
import LabelInput from '@components/atoms/input/LabelInput';
import {MainWrapper} from '@components/atoms/wrapper/MainWrapper';

export function MemoryForm({
  id, onSubmit, places, day, overlay, feedback, cancel, disabled, saveLabel = "저장하기",
}: {
  id: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  places?: ReactNode;
  day?: ReactNode;
  overlay?: ReactNode;
  feedback?: ReactNode;
  cancel?: ReactNode;
  saveLabel?: string;
  disabled?: boolean;
}) {
  return <div className="vvue-scroll h-full">
    <form id={id} onSubmit={onSubmit}>
      {overlay}
      <div className="flex flex-col items-stretch gap-8 p-4 pb-16">
        {places && <section>
          <div className="mb-4"><FontSelector fontInfo="jua-regular-24px">오늘의 장소</FontSelector></div>
          <div className="flex w-full flex-col items-center gap-2">{places}</div>
        </section>}
        {day && <section>
          <div className="mb-4"><FontSelector fontInfo="jua-regular-24px">이날의 추억</FontSelector></div>
          <MainWrapper primary round="all">{day}</MainWrapper>
        </section>}
        {feedback}
      </div>
    </form>
    <BottomButton form={id} type="submit" label="저장하기" progressLabel={saveLabel} leadingAction={cancel} disabled={disabled} onClick={() => {}} />
  </div>;
}

export function MemoryCommentInput({kind, inputName, form, id, disabled, maxLength}: {
  kind: 'day' | 'place';
  inputName: string;
  form: UseFormReturn<any>;
  id: string;
  disabled?: boolean;
  maxLength?: number;
}) {
  const isDay = kind === 'day';
  return <LabelInput inputType="textarea" inputName={inputName} useForm={form} id={id}
    labelName={isDay ? '하루를 돌아보며' : '이곳에서의 추억'}
    placeholder={isDay ? '하루를 돌아보면 어떤 기억이 남나요?' : '이곳에서 둘이 무엇을 했나요?'}
    inputStyle={isDay ? 'user' : 'place'} panelRound={isDay ? undefined : 'all'}
    maxLength={maxLength} disabled={disabled} />;
}
