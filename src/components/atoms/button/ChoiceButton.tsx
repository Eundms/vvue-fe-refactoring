import type { ButtonHTMLAttributes } from 'react';

export function ChoiceButton({ selected, children, ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean }) {
  return <button {...props} type="button" aria-pressed={selected}
    className="min-h-[44px] flex-1 rounded-lg border border-navy-100 px-1 text-sm aria-pressed:bg-navy-100">
    {children}
  </button>;
}
