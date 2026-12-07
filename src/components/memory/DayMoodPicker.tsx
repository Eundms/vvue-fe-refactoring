import {useId, useRef, useState} from 'react';
import {IoHappyOutline} from 'react-icons/io5';
import {dayMoods, type DayMood} from 'apis/memoryApi';

export default function DayMoodPicker({value, onChange}: {
  value?: DayMood | null;
  onChange: (mood: DayMood | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  return <div className="relative" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={event => {
    if (open && event.key === 'Escape') { event.preventDefault(); close(); }
  }}>
    <button type="button" ref={trigger} aria-label={value ? dayMoods[value].label + ' · 기분 변경' : '기분 이모지 선택'}
      aria-controls={id} aria-expanded={open} onClick={() => setOpen(!open)}
      className="grid h-11 w-11 place-items-center rounded-full text-xl text-navy-600">
      {value ? dayMoods[value].emoji : <IoHappyOutline size={20}/>}
    </button>
    {open && <div id={id} role="group" aria-label="그날의 기분"
      className="absolute bottom-full left-1/2 z-10 grid w-max -translate-x-1/3 grid-cols-4 rounded-xl border border-navy-100 bg-white p-1 shadow-md">
      {(Object.keys(dayMoods) as DayMood[]).map(mood => <button key={mood} type="button"
        title={dayMoods[mood].label} aria-label={dayMoods[mood].label} aria-pressed={value === mood}
        className="grid h-11 w-11 place-items-center rounded-lg text-xl aria-pressed:bg-navy-50"
        onClick={() => { onChange(value === mood ? null : mood); close(); }}>{dayMoods[mood].emoji}</button>)}
    </div>}
  </div>;
}
