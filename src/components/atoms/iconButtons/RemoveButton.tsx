import React from 'react';
import { IoClose, IoCloseCircle } from 'react-icons/io5';
export interface RemoveButtonProps {
  onClick: (e: any) => void;
  variant?: 'default' | 'photo';
  color?: string;
  size?: number;
  type?: 'button' | 'submit' | 'reset' | undefined;
  className?: string;
}

// eslint-disable-next-line react/display-name
export const RemoveButton = ({ onClick, color, size, variant = 'default', className = '', ...etc }: RemoveButtonProps) => {
  return (
    <button onClick={onClick} {...etc} className={variant === 'photo'
      ? `inline-flex h-11 w-11 items-start justify-end bg-transparent p-1 ${className}`
      : className}>
      {variant === 'photo'
        ? <span className="grid h-5 w-5 place-items-center rounded-full bg-black/70 text-white"><IoClose size={14} aria-hidden="true" /></span>
        : <IoCloseCircle color={color ?? 'white'} fontSize={size ?? 40} />}
    </button>
  );
};

export default RemoveButton;
