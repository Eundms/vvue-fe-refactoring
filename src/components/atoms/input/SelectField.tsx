import type {ReactNode, SelectHTMLAttributes} from 'react';
import {IoChevronDown} from 'react-icons/io5';
import styles from './select-field.module.css';

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  compact?: boolean;
  leadingIcon?: ReactNode;
};

export default function SelectField({compact, leadingIcon, className = '', ...props}: Props) {
  return <span className={`relative inline-flex min-w-0 max-w-full items-center ${compact ? '' : 'w-full'} ${className}`}>
    {leadingIcon && <span aria-hidden="true" className="pointer-events-none absolute left-3 z-[1] text-navy-600">{leadingIcon}</span>}
    <select {...props} className={`${styles.select} h-11 w-full min-w-0 cursor-pointer truncate rounded-xl border pr-8 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-500 disabled:cursor-default disabled:opacity-60 ${compact && props.value ? 'border-navy-200 bg-navy-50 text-navy-700' : 'border-navy-100 bg-white text-gray-900'} ${leadingIcon ? 'pl-9' : 'pl-3'} ${compact ? 'text-sm' : 'text-base'}`} />
    <IoChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-3 text-navy-600" />
  </span>;
}
