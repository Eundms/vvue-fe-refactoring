import type { ReactNode } from 'react';

type TextVariant = 'title' | 'section' | 'label' | 'body' | 'caption';

export default function FontSelector({variant, children}: {variant: TextVariant; children: ReactNode}) {
  return <div className={`vvue-type-${variant}`}>{children}</div>;
}
