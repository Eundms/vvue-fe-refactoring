import type { ReactNode } from 'react';

type TextVariant = 'header-title' | 'tab-label' | 'title' | 'section' | 'label' | 'body' | 'caption';

export default function FontSelector({variant, children}: {variant: TextVariant; children: ReactNode}) {
  return <div className={`vvue-type-${variant}`}>{children}</div>;
}
