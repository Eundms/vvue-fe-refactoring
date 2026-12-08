'use client';
import {useEffect, useRef, useState} from 'react';
import {ActionButton} from '@components/atoms/button/ActionButton';

interface Props {
  initialBody?: string;
  label: string;
  hint: string;
  action: string;
  pendingAction: string;
  errorMessage: string;
  onSave: (text: string) => Promise<void>;
  onCancel?: () => void;
}

export default function LetterEditor({initialBody = '', label, hint, action, pendingAction, errorMessage, onSave, onCancel}: Props) {
  const [body, setBody] = useState(initialBody);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = panel.current;
    if (!element || !viewport) return;
    const resize = () => {
      const available = viewport.offsetTop + viewport.height - element.getBoundingClientRect().top;
      element.style.maxHeight = Math.max(0, available) + 'px';
    };
    resize();
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', resize);
    return () => {
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', resize);
    };
  }, []);

  async function save() {
    if (busy || !body.trim()) return;
    setBusy(true);
    setMessage('');
    try {
      await onSave(body.trim());
    } catch {
      setMessage(errorMessage);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main ref={panel} className="h-full overflow-y-auto px-4 py-5">
      <label htmlFor="letter-body" className="block font-semibold">{label}</label>
      <p id="letter-opens" className="mb-4 mt-1 text-sm text-gray-600">{hint}</p>
      <div className="rounded-xl border border-navy-100 bg-white focus-within:border-navy-400">
        <div className="relative">
          <div aria-hidden="true" className="vvue-type-note invisible min-h-[35svh] whitespace-pre-wrap px-4 py-3">{body}{' '}</div>
          <textarea id="letter-body" aria-describedby="letter-opens letter-count" rows={5}
            className="vvue-type-note absolute inset-0 h-full w-full resize-none rounded-xl bg-transparent px-4 py-3 focus:outline-none"
            placeholder="올해 너와 함께한 순간 중에…" maxLength={2000}
            value={body} onChange={event => setBody(event.target.value)} />
        </div>
        <p id="letter-count" className="px-4 pb-3 text-right text-sm tabular-nums text-gray-600">{body.length.toLocaleString('ko-KR')} / 2,000자</p>
      </div>
      {message && <p role="alert" className="mt-3">{message}</p>}
      <div className="mt-4 pb-[env(safe-area-inset-bottom)]">
        <ActionButton disabled={busy || !body.trim()} onClick={save}>{busy ? pendingAction : action}</ActionButton>
        {onCancel && <ActionButton variant="quiet" disabled={busy} onClick={onCancel}>취소하기</ActionButton>}
      </div>
    </main>
  );
}
