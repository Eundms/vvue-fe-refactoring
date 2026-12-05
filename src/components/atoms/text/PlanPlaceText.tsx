import React from 'react';
import FontSelector from '../fontSelector/FontSelector';

interface IPlanPlaceTextProps {
  children: React.ReactNode;
}

export const PlanPlaceText = (props: IPlanPlaceTextProps) => {
  return (
    <div className='overflow-hidden truncate w-40'>
      <FontSelector variant="caption">
        {props.children}
      </FontSelector>
    </div>
  )
}