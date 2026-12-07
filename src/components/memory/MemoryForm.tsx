import {type FormEventHandler, type ReactNode} from 'react';
import {type UseFormReturn} from 'react-hook-form';
import {ActionButton} from '@components/atoms/button/ActionButton';
import FontSelector from '@components/atoms/fontSelector/FontSelector';
import DayMoodPicker from './DayMoodPicker';
import LabelInput from '@components/atoms/input/LabelInput';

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
  return <div className="flex h-full min-h-0 flex-col">
    <form className="vvue-scroll min-h-0 flex-1" id={id} onSubmit={onSubmit}>
      {overlay}
      <div className="flex flex-col items-stretch gap-8 p-4">
        {places && <section>
          <div className="mb-4"><FontSelector variant="section">오늘의 장소</FontSelector></div>
          <div className="flex w-full flex-col items-center gap-2">{places}</div>
        </section>}
        {day && <section>
          <div className="mb-4"><FontSelector variant="section">우리의 하루, 나의 한마디</FontSelector></div>
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">{day}</div>
        </section>}
        {feedback}
      </div>
    </form>
    <footer className="flex shrink-0 gap-3 bg-white px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {cancel}
      <ActionButton form={id} type="submit" className="w-full" disabled={disabled}>{saveLabel}</ActionButton>
    </footer>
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
    labelAction={isDay && <DayMoodPicker value={form.watch('mood')} onChange={mood => form.setValue('mood', mood, {shouldDirty:true})}/>}
    labelName={isDay ? '나의 한마디' : '이곳에서의 추억'}
    placeholder={isDay ? '하루를 돌아보면 어떤 기억이 남나요?' : '이곳에서 둘이 무엇을 했나요?'}
    inputStyle={isDay ? 'user' : 'place'} panelRound={isDay ? undefined : 'all'}
    maxLength={maxLength} disabled={disabled} />;
}
