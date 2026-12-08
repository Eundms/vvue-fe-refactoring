'use client';

import {useEffect, useRef, useState} from 'react';
import {IoMailOutline, IoHeart, IoCloseOutline} from 'react-icons/io5';
import DayMoodPicker from './DayMoodPicker';
import type {DayMood} from 'apis/memoryApi';
import api from 'apis';
import {ActionButton} from '@components/atoms/button/ActionButton';

export type Letter = {id:number; title:string; date:string; sender:string};

export default function MemoryLetter({letter, close}: {letter:Letter; close:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [writing,setWriting] = useState(false);
  const [text,setText] = useState('');
  const [mood,setMood] = useState<DayMood | null>(null);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  useEffect(()=>{dialog.current?.showModal()},[]);
  async function reply() {
    if (!text.trim() || saving) return;
    setSaving(true);
    try {
      const response = await api.post('/memory/'+letter.id+'/reply', {comment:text.trim(), mood});
      if (response.status !== 200) throw new Error('reply failed');
      window.location.assign('/memory/'+letter.id);
    } catch {
      setSaving(false);
      setError('저장하지 못했어요. 다시 시도해 주세요.');
    }
  }
  return <dialog ref={dialog} onClose={close} aria-labelledby="letter-title"
    className="m-auto w-[min(320px,90vw)] rounded-2xl bg-[#fffefa] p-5 text-center shadow-xl backdrop:bg-slate-900/35">
    <header className="flex items-center justify-between"><time className="text-sm text-slate-600">{letter.date}</time>
      <button aria-label="닫기" className="grid h-11 w-11 place-items-center" onClick={()=>dialog.current?.close()}><IoCloseOutline size={20}/></button></header>
    <div aria-hidden className="relative mx-auto mb-3 w-fit -rotate-6 text-navy-500">
      <IoMailOutline size={60}/>
      <span className="absolute inset-0 grid place-items-center">
        <IoHeart size={24} className="stroke-[#fffefa] [stroke-width:40] [paint-order:stroke]"/>
      </span>
    </div>
    <h2 className="vvue-type-memory-name text-2xl" id="letter-title">{letter.title}</h2>
    <p className="vvue-type-note mt-3">{letter.sender} 님이 한마디를 남겼어요.</p>
    <p className="mb-4 mt-1 text-sm text-slate-600">이날의 기억을 한 줄 남기면 글을 읽을 수 있어요.</p>
    {writing && <><div className="flex items-center gap-1"><label htmlFor="letter-note" className="vvue-type-label">나의 한마디</label>
      <DayMoodPicker value={mood} onChange={setMood}/></div><textarea autoFocus id="letter-note" maxLength={255} value={text}
      placeholder="이날, 어떤 순간이 기억나요?" onChange={e=>setText(e.target.value)}
      className="mb-2 w-full rounded-lg bg-navy-50 p-3"/></>}
    {error && <p role="alert">{error}</p>}
    <ActionButton className="w-full" disabled={saving || (writing && !text.trim())}
      onClick={()=>writing ? void reply() : setWriting(true)}>{writing?'저장하고 함께 읽기':'내 한마디 남기기'}</ActionButton>
  </dialog>;
}
