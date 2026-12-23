'use client';

import {useCallback, useLayoutEffect, useRef, useState} from 'react';
import {IoAdd, IoChevronBack, IoChevronForward, IoClose, IoRemove, IoScanOutline} from 'react-icons/io5';
import {TransformComponent, TransformWrapper} from 'react-zoom-pan-pinch';
import StoredImage from '@components/atoms/image/StoredImage';
import type {PictureProps} from 'apis/memoryApi';

export type PhotoSelection = {pictures: PictureProps[]; index: number; title: string};
const control = 'grid h-12 w-12 shrink-0 place-items-center rounded-full text-2xl hover:bg-white/15 active:bg-white/25 disabled:opacity-30';

function ZoomPhoto({src, alt}: {src:string; alt:string}) {
  const [ratio, setRatio] = useState<number>();
  const failed = useCallback(() => setRatio(0), []);
  return <TransformWrapper centerOnInit maxScale={5} doubleClick={{mode:'toggle', step:0.8}}>
    {({zoomIn, zoomOut, resetTransform}) => <>
      <div className="relative min-h-0 flex-1 [container-type:size]">
        {!ratio && <p role="status" className="absolute inset-0 grid place-items-center">
          {ratio == null ? '사진을 불러오는 중…' : '사진을 불러올 수 없어요.'}
        </p>}
        <TransformComponent wrapperStyle={{width:'100%', height:'100%', touchAction:'none'}}
          contentStyle={{width:ratio ? `min(100cqw, ${ratio * 100}cqh)` : 0,
            height:ratio ? `min(100cqh, ${100 / ratio}cqw)` : 0}}>
          <StoredImage src={src} alt={alt} fill sizes="100vw" priority draggable={false}
            className="select-none object-contain" onLoad={({currentTarget})=>setRatio(currentTarget.naturalWidth / currentTarget.naturalHeight)}
            onError={failed} onDownloadError={failed}/>
        </TransformComponent>
      </div>
      <div className="mx-auto my-3 flex gap-1 rounded-full bg-white/10 px-1">
        <button className={control} aria-label="축소" onClick={()=>zoomOut()}><IoRemove/></button>
        <button className={control} aria-label="화면에 맞추기" onClick={()=>resetTransform()}><IoScanOutline/></button>
        <button className={control} aria-label="확대" onClick={()=>zoomIn()}><IoAdd/></button>
      </div>
    </>}
  </TransformWrapper>;
}

export default function MemoryPhotoViewer({selection, close}: {selection:PhotoSelection; close:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const {title, pictures} = selection;
  const [index, setIndex] = useState(selection.index);
  const last = pictures.length - 1;
  useLayoutEffect(()=>{
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} aria-label="사진 크게 보기" onCancel={close}
    onKeyDown={event=>{
      if (event.key === 'ArrowLeft' && index > 0) setIndex(index-1);
      if (event.key === 'ArrowRight' && index < last) setIndex(index+1);
    }}
    className="m-auto h-[100dvh] max-h-none w-full max-w-none overflow-hidden bg-[#090c11] p-0 text-white backdrop:bg-[#090c11]">
    <div className="flex h-full flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <header className="flex items-center gap-2 py-2 pl-5 pr-2">
        <h2 className="min-w-0 flex-1 truncate font-semibold">{title}</h2>
        {last > 0 && <span aria-live="polite" className="text-sm tabular-nums">{index+1} / {pictures.length}</span>}
        <button className={control} aria-label="사진 닫기" onClick={close}><IoClose/></button>
      </header>
      <ZoomPhoto key={index} src={pictures[index].url} alt={last ? title+' 사진 '+(index+1) : title}/>
      {last > 0 && <div className="absolute inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] flex justify-between pointer-events-none">
        <button className={control+' pointer-events-auto'} aria-label="이전 사진" disabled={!index} onClick={()=>setIndex(index-1)}><IoChevronBack/></button>
        <button className={control+' pointer-events-auto'} aria-label="다음 사진" disabled={index===last} onClick={()=>setIndex(index+1)}><IoChevronForward/></button>
      </div>}
    </div>
  </dialog>;
}
