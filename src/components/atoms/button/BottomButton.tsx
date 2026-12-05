import { ActionButton } from '@components/atoms/button/ActionButton';
import React from 'react';
import { cls } from 'utils/cls';

interface IBottomButtonProps {
  onClick: (e: any) => void;
  label: LABEL_TYPE;
  progressLabel?: string;
  type?: 'button' | 'submit' | 'reset' | undefined;
  form?: string;
  disabled?: boolean;
  leadingAction?: React.ReactNode;
}

export type LABEL_TYPE = 'default' | '연결하기' | '시작하기' | '수정하기' | '저장하기' | '이날 장소 저장';

export const BottomButton = ({ onClick, label, progressLabel, leadingAction, ...etc }: IBottomButtonProps) => {
  return (
    <div
      className={cls('absolute flex w-full gap-3 px-4 z-10', label === '저장하기' ? 'bottom-4' : ' bottom-8')}
    >
      {leadingAction}
      <ActionButton onClick={onClick} {...etc} className="w-full">
        {progressLabel ?? label}
      </ActionButton>
    </div>
  );
};
