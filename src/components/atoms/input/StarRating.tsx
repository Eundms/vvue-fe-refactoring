'use client';
import React, { DetailedHTMLProps, useState } from 'react';
import { UseFormReturn, useWatch } from 'react-hook-form';
import { IoStar, IoStarOutline } from 'react-icons/io5';

export interface StarRatingProps extends DetailedHTMLProps<any, any> {
  useForm: UseFormReturn<any>;
  name: string;
  idx: number;
}

export function StarRating({useForm, idx}: StarRatingProps) {
  const field = `placeMemories.${idx}.rating`;
  const rating = useWatch({control: useForm.control, name: field});
  const [preview, setPreview] = useState<number | null>(null);
  const visible = preview ?? rating;

  return <fieldset className="flex justify-center" onPointerLeave={() => setPreview(null)}>
    <legend className="sr-only">장소 별점</legend>
    {[1, 2, 3, 4, 5].map(star => (
      <div key={star} className="relative h-[50px] w-[50px] text-[#FFB300]">
        <IoStarOutline aria-hidden size="100%" />
        <IoStar aria-hidden size="100%" className="absolute inset-0"
          style={{clipPath: `inset(0 ${visible >= star ? 0 : visible >= star - 0.5 ? 50 : 100}% 0 0)`}} />
        {[star - 0.5, star].map((value, half) => (
          <input key={value} type="radio" name={field} aria-label={value + '점'} checked={rating === value}
            onChange={() => useForm.setValue(field, value, {shouldDirty: true})}
            onPointerEnter={e => { if (e.pointerType === 'mouse') setPreview(value); }}
            className={'absolute top-0 h-full w-1/2 cursor-pointer appearance-none rounded focus-visible:outline ' +
              (half ? 'right-0' : 'left-0')} />
        ))}
      </div>
    ))}
  </fieldset>;
}
export default StarRating;
