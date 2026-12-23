'use client';

import {useEffect, useRef, type PointerEvent, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import styles from './empty-map.module.css';

export default function PlaceSheet({title, subtitle, onClose, children}: {
  title:string; subtitle:string; onClose:() => void; children:ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{id:number; start:number} | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    const element = dialog.current!;
    const opener = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({preventScroll:true});
    };
  }, []);

  function offset(event: PointerEvent) {
    if (drag.current?.id !== event.pointerId) return 0;
    return Math.max(0, event.clientY - drag.current.start);
  }
  function reset() {
    drag.current = null;
    panel.current?.style.removeProperty('transform');
    panel.current?.removeAttribute('data-dragging');
  }

  return createPortal(<dialog ref={dialog} className={styles.sheetLayer} aria-labelledby="place-memory-heading"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div ref={panel} className={styles.sheet}>
      <header className={styles.sheetHead}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return;
          moved.current = false;
          drag.current = {id:event.pointerId, start:event.clientY};
          (event.target as Element).setPointerCapture(event.pointerId);
          panel.current?.setAttribute('data-dragging', '');
        }}
        onPointerMove={event => {
          if (drag.current?.id !== event.pointerId) return;
          const distance = offset(event);
          if (distance > 5) moved.current = true;
          panel.current!.style.transform = 'translateY(' + distance + 'px)';
        }}
        onPointerUp={event => {
          if (drag.current?.id !== event.pointerId) return;
          const distance = offset(event);
          reset();
          if (distance >= 64) onClose();
        }}
        onLostPointerCapture={reset} onPointerCancel={reset}>
        <button type="button" className={styles.grip} aria-label="장소 추억 닫기"
          onClick={event => { if (!event.detail || !moved.current) onClose(); }}><span/></button>
        <h2 id="place-memory-heading">{title}</h2>
        <small>{subtitle}</small>
      </header>
      <div className={styles.sheetBody}>{children}</div>
    </div>
  </dialog>, document.body);
}
