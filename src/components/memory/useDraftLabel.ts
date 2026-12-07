import {useEffect,useState} from 'react';
import {openDraftStore,draftTransaction,visitDraftKey} from './visitDraftStore';
import type {ScheduleTotalProps} from 'apis/schedulesApi';

export function useDraftLabel(visit?:ScheduleTotalProps) {
  const schedule=visit?.scheduleResDto;
  const [found,setFound]=useState('');
  const userId=typeof window==='undefined' ? 0 : Number(localStorage.getItem('userId'));
  const key=userId && schedule && !visit?.wroteMemory
    ? visitDraftKey(userId,schedule.marriedId,schedule.id,schedule.curDate) : '';
  useEffect(()=>{
    if (!key) return;
    let active=true;
    const check=()=>openDraftStore().then(db=>draftTransaction(db,'readonly',store=>store.getKey(key)))
      .then(value=>{if(active)setFound(value===key ? key : '');}).catch(()=>{if(active)setFound('');});
    void check();
    window.addEventListener('pageshow',check);
    return ()=>{active=false;window.removeEventListener('pageshow',check);};
  },[key]);
  return !!key && found===key;
}
