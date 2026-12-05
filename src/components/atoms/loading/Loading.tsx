import React from 'react';
import { cls } from 'utils/cls';



export default function Loading({ label }: { label?: string }) {
  return (
    <div role={label ? 'status' : undefined} className={label
      ? 'flex h-full w-full flex-col items-center justify-center gap-3 bg-white px-4'
      : 'absolute w-full top-1/2 transform -translate-y-1/2 flex justify-center items-center text-center'}>
      <div aria-hidden="true" className={label ? 'grid h-12 w-12 place-items-center rounded-2xl bg-navy-50' : 'flex justify-center'}>
        <div
            className={cls('motion-safe:animate-spin rounded-full border-t-navy-600', label ? 'h-5 w-5 border-2 border-navy-100 border-t-navy-600' : 'mt-4 h-8 w-8 border-4 border-gray-300 border-t-navy-600')}
        />
      </div>
      {label && <span className="text-sm font-medium text-gray-600" style={{fontFamily:'Pretendard, sans-serif'}}>{label}</span>}
    </div>
  );
}