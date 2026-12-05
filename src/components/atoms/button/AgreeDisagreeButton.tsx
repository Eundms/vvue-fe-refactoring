import React from 'react';
import { ActionButton } from './ActionButton';

interface IAgreeDisagreeButtonProps {
  onClick: (e: any) => void;
  label: LABEL_TYPE;
  type?: COLOR_TYPE;
  className?: string;
}

export type LABEL_TYPE = 'default' | '네' | '아니오';
export type COLOR_TYPE = 'default' | 'cancel';

const AgreeDisagreeButton = ({
  onClick,
  label,
  type,
  className,
  ...etc
}: IAgreeDisagreeButtonProps) => {
  return (
    <ActionButton onClick={onClick} {...etc} className={className}
      variant={type === 'cancel' ? 'secondary' : 'primary'}>{label}</ActionButton>
  );
};

export default AgreeDisagreeButton;
