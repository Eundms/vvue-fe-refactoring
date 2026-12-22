import {useRef, useState, type ReactNode} from 'react';
import styles from './empty-map.module.css';

export default function VisitPanel({children, hasMap}:{children:ReactNode;hasMap:boolean}) {
  const [level,setLevel]=useState(1);
  const drag=useRef<number>();
  const moved=useRef(false);
  return <div className={styles.panel} data-level={hasMap ? level : 2}>
    {hasMap && <button type="button" className={styles.grip}
      aria-expanded={level===2} aria-label={level===2?'장소 목록 접기':'장소 목록 펼치기'}
      onPointerDown={e=>{
        if (!e.isPrimary || e.button!==0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current=e.clientY;
        moved.current=false;
      }}
      onPointerUp={e=>{
        if (!e.isPrimary || drag.current===undefined) return;
        const delta=e.clientY-drag.current;
        drag.current=undefined;
        if (Math.abs(delta)<16) return;
        moved.current=true;
        setLevel(n=>Math.max(0,Math.min(2,n-Math.sign(delta))));
      }}
      onPointerCancel={()=>{drag.current=undefined}}
      onClick={e=>{if (!e.detail || !moved.current) setLevel(level===2?1:2)}}>
      <span/>
    </button>}
    {children}
  </div>;
}
