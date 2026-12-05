'use client';

import {signIn} from 'next-auth/react';
import {ActionButton} from '@components/atoms/button/ActionButton';
import {IoChevronForward} from 'react-icons/io5';
import useSWR from 'swr';
import {getUserInfoApi} from 'apis/userApi';

function AccountSetting({label, action, value}: {
  label: string;
  action: 'UPDATE_PASSWORD' | 'UPDATE_EMAIL';
  value?: string;
}) {
  return <button type="button" className="mt-2 flex w-full items-center justify-between gap-3 rounded-lg bg-white px-4 py-4 text-left"
    onClick={() => void signIn('keycloak', {callbackUrl: '/auth?returnTo=settings'}, {kc_action: action, prompt: 'login'})}>
    <span className="min-w-0">
      {label}
      {value && <span className="mt-1 block break-all text-sm text-gray-600">{value}</span>}
    </span>
    <IoChevronForward aria-hidden className="shrink-0 text-gray-500" />
  </button>;
}

export default function PasswordSettings() {
  const {data} = useSWR('myInfo', getUserInfoApi);
  return <section className="mb-6">
    <h2 className="px-2 text-sm font-semibold text-gray-700">계정 및 보안</h2>
    <AccountSetting label="비밀번호 변경" action="UPDATE_PASSWORD" />
    <AccountSetting label="대표 이메일 변경" action="UPDATE_EMAIL" value={data?.data.email ?? undefined} />
    <p className="mt-2 px-2 text-sm text-gray-600">
      새 주소로 받은 인증 링크를 누르면 대표 이메일이 바뀌어요. 그전까지는 기존 주소로 비밀번호를 찾을 수 있어요.
    </p>
    <ActionButton variant="quiet" className="mt-1" onClick={() => void signIn('keycloak', {callbackUrl: '/auth?returnTo=settings'})}>
      인증한 이메일 확인하기
    </ActionButton>
  </section>;
}
