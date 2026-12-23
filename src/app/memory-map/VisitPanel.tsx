import {useRef, useState, type ReactNode, type PointerEvent} from 'react';
import styles from './empty-map.module.css';

const gripHeight = 44;
const maxRatio = 0.89;
type Drag = {id:number; y:number; height:number; available:number; moved:boolean};

export default function VisitPanel({children, hasMap}:{children:ReactNode;hasMap:boolean}) {
  const [ratio,setRatio] = useState(0.51);
  const previous = useRef(ratio);
  const drag = useRef<Drag>();
  const panel = useRef<HTMLDivElement>(null);
  const suppressClick = useRef(false);
  const collapsed = hasMap && ratio===0;

  function start(e:PointerEvent<HTMLButtonElement>) {
    const el=panel.current;
    if(!el?.parentElement || !e.isPrimary || e.button!==0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    suppressClick.current=false;
    drag.current={id:e.pointerId,y:e.clientY,height:el.getBoundingClientRect().height,
      available:el.parentElement.clientHeight,moved:false};
  }

  function move(e:PointerEvent<HTMLButtonElement>) {
    const d=drag.current;
    const el=panel.current;
    if(!d || d.id!==e.pointerId || !el) return;
    const delta=d.y-e.clientY;
    if(!d.moved && Math.abs(delta)<5) return;
    d.moved=true;
    suppressClick.current=true;
    el.dataset.dragging='true';
    const height=Math.max(gripHeight,Math.min(d.available*maxRatio,d.height+delta));
    el.style.height=height+'px';
    return height;
  }

  function finish(e:PointerEvent<HTMLButtonElement>, cancel=false) {
    const d=drag.current;
    const el=panel.current;
    if(!d || d.id!==e.pointerId || !el) return;
    const height=cancel ? undefined : move(e);
    drag.current=undefined;
    delete el.dataset.dragging;
    el.style.removeProperty('height');
    if(height===undefined) return;
    if(height<gripHeight+40) {
      if(ratio) previous.current=ratio;
      setRatio(0);
    } else {
      setRatio(height/d.available);
    }
  }

  return <div ref={panel} className={styles.panel} data-collapsed={collapsed}
    style={{'--panel-height':collapsed ? gripHeight+'px' : ratio*100+'%'} as React.CSSProperties}>
    {hasMap && <button type="button" className={styles.grip}
      aria-expanded={!collapsed} aria-label={collapsed?'장소 목록 펼치기':'장소 목록 최소화'}
      onPointerDown={start} onPointerMove={move} onPointerUp={e=>finish(e)}
      onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)}
      onClick={e=>{
        if(e.detail && suppressClick.current) return;
        if(!collapsed) previous.current=ratio;
        setRatio(collapsed ? previous.current : 0);
      }}>
      <span/>
    </button>}
    <div className={styles.panelBody}>{children}</div>
  </div>;
}
