'use client';

import {useEffect, useRef, useState, type FormEvent} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import useSWR from 'swr';
import {IoAdd, IoAddCircleOutline, IoCheckmark, IoCloseOutline, IoEllipsisHorizontal, IoPencilOutline} from 'react-icons/io5';
import {ActionButton} from '@components/atoms/button/ActionButton';
import {RedirectButton} from '@components/atoms/iconButtons/RedirectButton';
import ProfileImageView from '@components/atoms/image/ProfileImageView';
import styles from '@components/molecules/profileInfo/profileFactSheet.module.css';
import {Mascots} from 'app/taste-note/QuestionParts';
import logo from 'assets/LogoOnly.png';
import {getMarriedInfoApi} from 'apis/marriedApi';
import {bucketRequest, BucketError, useBucket, type Item} from 'apis/bucketApi';

type Editor = {kind:'new'} | {kind:'menu'|'date'|'edit'|'delete'; item:Item};
type Change = Editor | {kind:'toggle'; item:Item};
const title = '우리의 버킷리스트';
const icon = 'inline-flex h-11 w-11 shrink-0 items-center justify-center';

function send(change:Change, coupleId:number, value:string) {
  if (change.kind==='new') return bucketRequest('POST','',{coupleId,title:value});
  const {item,kind}=change;
  const path='/'+item.id;
  const version='?version='+item.version;
  if (kind==='delete') return bucketRequest('DELETE',path+version);
  if (kind==='edit') return bucketRequest('PUT',path+version,{title:value});
  if (kind==='menu') throw Error('Invalid change');
  return bucketRequest('PUT',path+'/completion'+version,
    kind==='date'?{done:true,day:value}:{done:!item.completedOn});
}

export default function BucketPage(){
  const {key,me,board,error,retry}=useBucket();
  const client=useQueryClient();
  const {data:relationship}=useSWR('marriedInfo',getMarriedInfoApi);
  const pair=relationship?.data;
  const [sheet,setSheet]=useState<Editor>();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const saving=useRef(false);
  const [undo,setUndo]=useState<Item>();
  useEffect(()=>{
    if(!undo)return;
    const timer=setTimeout(()=>setUndo(undefined),4000);
    return ()=>clearTimeout(timer);
  },[undo]);
  useEffect(()=>{setSheet(undefined);setUndo(undefined);setMessage('');},[me,board?.coupleId]);

  function open(editor?:Editor){
    setMessage(''); setUndo(undefined); setSheet(editor);
  }
  async function save(change:Change,value=''){
    if(saving.current || !board)return;
    saving.current=true;
    setBusy(true);setMessage('');setUndo(undefined);
    try{
      const next=await send(change,board.coupleId,value.trim());
      await client.cancelQueries({queryKey:key});
      client.setQueryData(key,next);
      setSheet(undefined);
      if(change.kind==='toggle' && !change.item.completedOn){
        setUndo(next.items.find(i=>i.id===change.item.id));
      }
      void client.invalidateQueries({queryKey:key});
    }catch(e){
      if(e instanceof BucketError && [403,404,409].includes(e.status)){
        setSheet(undefined);
        setMessage('목록이 바뀌었어요. 다시 확인해 주세요.');
        void retry();
      }else setMessage('저장하지 못했어요. 다시 시도해 주세요.');
    }finally{saving.current=false;setBusy(false);}
  }

  function row(item:Item){
    const {completedOn:day,authorId}=item;
    const author=pair?.id===board?.coupleId ? [pair?.first,pair?.second].find(person=>person?.id===authorId) : null;
    return <li key={item.id} className="flex items-start border-b border-gray-100 py-3 last:border-0">
      <button type="button" className={icon+' -ml-2 mr-1'} aria-pressed={!!day} disabled={busy}
        aria-label={item.title+(day?' 완료 취소':' 완료')} onClick={()=>save({kind:'toggle',item})}>
        <span className={'grid h-6 w-6 place-items-center rounded-lg border '+(day?'border-navy-400 bg-navy-400 text-white':'border-gray-300')}>
          {day && <IoCheckmark aria-hidden size={19}/>}
        </span>
      </button>
      <div className="min-w-0 flex-1 pt-2.5">
        <h3 className={'break-words font-bold leading-6 '+(day?'text-gray-600':'text-[17px]')}>{item.title}</h3>
        {day?<button type="button" disabled={busy} className="flex min-h-[44px] items-center gap-1 text-sm text-slate-600"
          aria-label={item.title+' 함께한 날 수정 '+day} onClick={()=>open({kind:'date',item})}>
          {day.replaceAll('-','.')}<IoPencilOutline aria-hidden size={14} className="text-navy-600"/>
        </button>:<div className="mt-1.5 flex items-center gap-2 text-sm text-gray-600">
          <ProfileImageView sizeType={undefined} className="h-6 w-6 shrink-0" src={author?.picture?.url || logo} alt=""/>
          <span className="truncate">{author?.nickname || (authorId===me?'나':'상대방')}</span>
        </div>}
      </div>
      {authorId===me && <button type="button" aria-label={item.title+' 더보기'} disabled={busy}
        className={icon+' -mr-2 text-gray-500'} onClick={()=>open({kind:'menu',item})}><IoEllipsisHorizontal size={21}/></button>}
    </li>;
  }

  const pending=board?.items.filter(i=>!i.completedOn)??[];
  const done=board?.items.filter(i=>!!i.completedOn)??[];
  const add=<ActionButton onClick={()=>open({kind:'new'})}><IoAdd size={20}/>추가하기</ActionButton>;
  return <main className="flex h-full min-h-0 flex-col bg-white text-gray-900">
    <header className="relative grid min-h-[54px] shrink-0 place-items-center border-b border-gray-200">
      <RedirectButton href="/myvvue" className="absolute left-2"/>
      <h1 className="vvue-type-header-title">{title}</h1>
      {board && <button type="button" className={icon+' absolute right-2 text-navy-600'} aria-label="항목 추가"
        onClick={()=>open({kind:'new'})}><IoAddCircleOutline size={26}/></button>}
    </header>
    {!board?<div className="m-auto text-center text-sm" role="status">
      {error?<><p>목록을 불러오지 못했어요.</p><ActionButton variant="quiet" onClick={()=>retry()}>다시 시도</ActionButton></>:'목록을 불러오고 있어요.'}
    </div>:!board.items.length?<div className="m-auto text-center">
      <Mascots/><h2 className="vvue-type-header-title my-5">우리 꼭 하자</h2>{add}
    </div>:<div className="vvue-scroll min-h-0 flex-1 pb-16 [overflow-wrap:anywhere]">
      <div className="flex items-center justify-between overflow-hidden bg-navy-50 px-6 pb-4">
        <h2 className="vvue-type-memory-name relative z-10 shrink-0 text-2xl text-navy-900">우리 꼭 하자</h2>
        <div className="max-w-[45%] [&>div]:max-w-full"><Mascots/></div>
      </div>
      <div className="relative -mt-5 rounded-t-3xl bg-white px-4 pt-2">
        {pending.length?<ul>{pending.map(row)}</ul>:<div className="py-5 text-center">{add}</div>}
      </div>
      {!!done.length && <section className="border-t-8 border-gray-100 px-4 pt-4">
        <h2 className="vvue-type-section">함께한 일 <span className="ml-1 text-sm text-gray-500">{done.length}</span></h2>
        <ul>{done.map(row)}</ul>
      </section>}
    </div>}
    {!sheet && message && <p role="alert" className="p-3 text-center text-sm text-red-700">{message}</p>}
    {undo && <div role="status" className="fixed inset-x-4 bottom-6 mx-auto flex max-w-[450px] items-center justify-between rounded-xl bg-gray-800 px-4 text-sm text-white">
      함께한 일로 옮겼어요.<button className="h-11 font-bold" onClick={()=>save({kind:'toggle',item:undo})}>되돌리기</button></div>}
    {board && sheet && <BucketSheet key={sheet.kind} editor={sheet} today={board.today} busy={busy} error={message}
      open={open} save={save}/>}
  </main>;
}

function BucketSheet({editor,today,busy,error,open,save}:{
  editor:Editor;today:string;busy:boolean;error:string;open:(editor?:Editor)=>void;save:(editor:Editor,value:string)=>void
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const {kind}=editor;
  const [draft,setDraft]=useState(editor.kind==='new'?'':editor.kind==='date'?editor.item.completedOn??'':editor.item.title);
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();el.querySelector('input')?.focus();
    return ()=>el.close();
  },[]);
  function submit(e:FormEvent){e.preventDefault();if(!busy && draft.trim())save(editor,draft);}
  const heading=editor.kind==='menu'?editor.item.title:kind==='new'?'같이 뭐 할까?':kind==='delete'?'목록에서 지울까요?':kind==='date'?'함께한 날':'수정하기';
  return <dialog ref={dialog} aria-labelledby="bucket-title" onCancel={e=>{e.preventDefault();if(!busy)open();}}
    onClick={e=>{if(e.target===dialog.current && !busy)open();}}
    className="fixed inset-x-0 bottom-0 top-auto mx-auto mb-0 max-h-[92dvh] w-full max-w-[500px] overflow-auto rounded-t-3xl bg-white p-0 text-gray-900 backdrop:bg-[rgba(15,28,49,0.34)]">
    <form onSubmit={submit} className={styles.form}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="bucket-title" className="vvue-type-header-title break-words [overflow-wrap:anywhere]">{heading}</h2>
        <button type="button" aria-label="닫기" disabled={busy} onClick={()=>open()} className={icon+' -mr-2'}><IoCloseOutline size={22}/></button>
      </div>
      {editor.kind==='menu'?<>
        <ActionButton variant="secondary" onClick={()=>open({kind:'edit',item:editor.item})}>수정하기</ActionButton>
        <ActionButton variant="quiet" onClick={()=>open({kind:'delete',item:editor.item})}>지우기</ActionButton>
      </>:<>
        {kind==='delete'?<p className="text-sm">상대방의 목록에서도 사라져요.</p>:<>
          <input type={kind==='date'?'date':'text'} aria-label={kind==='date'?'함께한 날':'하고 싶은 일'}
            required disabled={busy} value={draft} maxLength={120} min={kind==='date'?'1000-01-01':undefined}
            max={kind==='date'?today:undefined} onChange={e=>setDraft(e.target.value)}
            className="h-12 w-full min-w-0 rounded-lg bg-navy-50 px-3 text-base" placeholder="예) 둘이서 밤바다 보러 가기"/>
          {kind==='new' && <p className="text-sm text-gray-600">상대방에게도 바로 보여요.</p>}
        </>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <ActionButton type="submit" disabled={busy||!draft.trim()} variant={kind==='delete'?'danger':'primary'}>
          {busy?'저장 중':kind==='delete'?'지우기':kind==='new'?'추가하기':'저장하기'}
        </ActionButton>
      </>}
    </form>
  </dialog>;
}
