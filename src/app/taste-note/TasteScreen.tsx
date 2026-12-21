'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { ActionButton, ActionLink } from '@components/atoms/button/ActionButton';
import { RedirectButton } from '@components/atoms/iconButtons/RedirectButton';
import { TasteError } from 'apis/tasteApi';
import { usePaired } from 'context/CoupleGate';

export function useTasteData<T>(key: string, load: (userId: number) => Promise<T>) {
  const {data: session} = useSession();
  const userId = (session as {vvue?: {userId: number}} | null)?.vvue?.userId;
  const paired = usePaired();
  const client = useQueryClient();
  const queryKey = ['taste', userId, key];
  const {data, error, refetch} = useQuery({
    queryKey, queryFn: () => load(userId!), enabled: paired && !!userId,
    retry: false, cacheTime: 0,
  });
  useEffect(() => {
    if (!paired || !userId) return;
    const update = () => { void refetch(); };
    window.addEventListener('vvue:taste', update);
    return () => window.removeEventListener('vvue:taste', update);
  }, [paired, userId, refetch]);

  async function replace(value: T) {
    // An earlier GET must not roll a completed submission back to the editor.
    await client.cancelQueries({queryKey});
    client.setQueryData(queryKey, value);
  }

  const unavailable = !paired || (error instanceof TasteError && [401, 403, 404].includes(error.status));
  return {data: unavailable ? undefined : data, error, unavailable, refetch, replace};
}

export function useTasteBack(fallback: string) {
  const router = useRouter();
  return () => {
    if (window.history.length > 1) router.back();
    else router.replace(fallback);
  };
}

export function TasteScreen({title, onBack, action, children, composing}: {
  title: string;
  onBack: () => void;
  action?: ReactNode;
  children: ReactNode;
  composing?: boolean;
}) {
  return <main className="flex h-full flex-col bg-navy-50 text-gray-900 [overflow-wrap:anywhere] [word-break:keep-all]">
    <header className={'relative grid shrink-0 place-items-center border-b border-gray-200 bg-white px-14 py-1 text-center ' +
      (composing ? 'min-h-[62px]' : 'min-h-[54px]')}>
      <RedirectButton onClick={onBack} className="absolute left-2"/>
      <h1 className="vvue-type-header-title">{title}</h1>
      {action}
    </header>
    <div className="vvue-scroll min-h-0 flex-1 scroll-pb-28 overscroll-contain">{children}</div>
  </main>;
}

export function TasteStatus({title, unavailable, error, retry, onBack}: {
  title: string;
  unavailable: boolean;
  error: unknown;
  retry: () => void;
  onBack: () => void;
}) {
  return <TasteScreen title={title} onBack={onBack}>
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      {unavailable ? <>
        <p role="status">지금은 이 {title === '취향 노트' ? '노트를' : '질문을'} 열 수 없어요.</p>
        <ActionLink href="/main">홈으로</ActionLink>
      </> : error ? <>
        <p role="alert">불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
        <ActionButton onClick={retry}>다시 시도</ActionButton>
      </> : <p role="status">불러오는 중이에요.</p>}
    </div>
  </TasteScreen>;
}
