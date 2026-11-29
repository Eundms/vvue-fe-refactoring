'use client';
import { useState } from 'react';
import api from 'apis';

export default function InviteHome() {
  const [link, setLink] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function issue() {
    setBusy(true);
    const res = await api.post('/invites');
    if (res.data?.token) { setLink(location.origin + '/invite#' + res.data.token); setMessage(''); }
    else setMessage('초대를 만들지 못했어요. 다시 시도해 주세요.');
    setBusy(false);
  }
  async function cancel() {
    const res = await api.delete('/invites');
    if (res.status === 200) { setLink(''); setMessage('초대를 취소했어요.'); }
    else setMessage('취소하지 못했어요. 다시 시도해 주세요.');
  }
  return <main className="couple-home"><section><h1>상대방을 초대해 주세요</h1>
    <p>상대방이 수락하면 두 사람의 달력과 추억 지도가 열려요.</p>
    {link ? <><label htmlFor="invite-link">초대 링크 · 7일간 유효</label>
      <input id="invite-link" readOnly value={link} onFocus={e => e.target.select()} />
      <button onClick={async () => { try { await navigator.clipboard.writeText(link); setMessage('링크를 복사했어요.'); } catch { setMessage('위 링크를 선택해 복사해 주세요.'); } }}>링크 복사</button>
      <button className="secondary" onClick={cancel}>초대 취소</button></>
      : <button disabled={busy} onClick={issue}>초대 링크 만들기</button>}
    <p role="status">{message}</p></section></main>;
}
