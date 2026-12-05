import React from 'react';

export default function Loading({ label }: { label?: string }) {
  return (
    <div role={label ? 'status' : undefined} className={label
      ? 'flex h-full w-full flex-col items-center justify-center gap-3 bg-white px-4'
      : 'absolute w-full top-1/2 transform -translate-y-1/2 flex justify-center items-center text-center'}>
      <div aria-hidden="true" className={label ? 'grid h-12 w-12 place-items-center rounded-full bg-navy-50' : 'flex justify-center'}>
        <svg viewBox="0 0 24 24" fill="none" className={label ? 'h-5 w-5 motion-safe:animate-spin' : 'mt-4 h-8 w-8 motion-safe:animate-spin'}>
          <circle cx="12" cy="12" r="9" strokeWidth="3" stroke="currentColor" className={label ? 'text-navy-100' : 'text-gray-300'} />
          <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="text-navy-600" />
        </svg>
      </div>
      {label && <span className="text-sm font-medium text-gray-600" style={{fontFamily:'Pretendard, sans-serif'}}>{label}</span>}
    </div>
  );
}