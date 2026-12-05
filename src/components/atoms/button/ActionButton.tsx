import Link from 'next/link';
import type { ComponentPropsWithoutRef } from 'react';
import './primary-button.css';

type Variant = 'primary' | 'secondary' | 'quiet' | 'inverse' | 'danger';
type Appearance = { variant?: Variant; className?: string };

function actionClass({ variant = 'primary', className = '' }: Appearance) {
  return `vvue-primary-button vvue-action vvue-action--${variant} ${className}`.trim();
}

export function ActionButton({ variant, className, type = 'button', ...props }:
  ComponentPropsWithoutRef<'button'> & Appearance) {
  return <button {...props} type={type} className={actionClass({ variant, className })} />;
}

export function ActionLink({ variant, className, ...props }: ComponentPropsWithoutRef<typeof Link> & Appearance) {
  return <Link {...props} className={actionClass({ variant, className })} />;
}
