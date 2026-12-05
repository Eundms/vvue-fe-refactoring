import { ChoiceButton } from '../button/ChoiceButton';
import FontSelector from '../fontSelector/FontSelector';
import { GenderType } from 'app/user/profile/page';

export type inputType = 'INPUT' | 'REPEAT' | 'GENDER';

interface InputItemProps {
  nowRepeat?: any;
  gender?: GenderType;
  handleChooseNo?: (e: any) => void;
  handleChooseMonthly?: (e: any) => void;
  handleChooseAnnual?: (e: any) => void;
  handleChooseMale?: (e: any) => void;
  handleChooseFemale?: (e: any) => void;
  inputType: inputType;
  onChange?: any;
  children: React.ReactNode;
  scheduleName?: string;
  value?: string;
  inputId?: string;
  disabled?: boolean;
}

export const InputItem = (props: InputItemProps) => {
  return (
    <div className='w-full h-full flex flex-col justify-center items-center gap-2 px-2 py-4 bg-white'>
      <div className='w-full flex flex-col justify-center gap-2'>
        <FontSelector fontInfo='jua-regular-16px'>
          {props.inputId ? <label htmlFor={props.inputId}>{props.children}</label> : props.children}
        </FontSelector>
      </div>
      {props.inputType === 'INPUT' ? (
        <div className='w-full'>
          <FontSelector fontInfo='pretendard-regular-md'>
            <input
              id={props.inputId}
              disabled={props.disabled}
              value={props.value}
              onChange={props.onChange}
              className='w-full rounded-lg bg-[#E5F0FF] text-[#757575] items-center p-2 focus:border-2 focus:outline-none focus:ring ring-[#E5F0FF] focus:border-[#B7D5FF]'
              style={{ color: '#757575' }}
            />
          </FontSelector>
        </div>
      ) : props.inputType === 'REPEAT' ? (
        <div className="flex w-full gap-2">
          <ChoiceButton selected={props.nowRepeat === 'NONREPEAT'} onClick={props.handleChooseNo}>반복 없음</ChoiceButton>
          <ChoiceButton selected={props.nowRepeat === 'MONTHLY'} onClick={props.handleChooseMonthly}>매달 반복</ChoiceButton>
          <ChoiceButton selected={props.nowRepeat === 'YEARLY'} onClick={props.handleChooseAnnual}>매년 반복</ChoiceButton>
        </div>
      ) : props.inputType === 'GENDER' ? (
        <div className="flex w-full gap-2">
          <ChoiceButton selected={props.gender === 'MALE'} onClick={props.handleChooseMale}>남자</ChoiceButton>
          <ChoiceButton selected={props.gender === 'FEMALE'} onClick={props.handleChooseFemale}>여자</ChoiceButton>
        </div>
      ) : (
        <></>
      )}
    </div>
  );
};
