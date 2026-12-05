'use client';
import { signIn } from 'next-auth/react';
import { IoChevronForward } from 'react-icons/io5';

export default function PasswordSettings() {
  return <section className="mb-6">
    <h2 className="px-2 text-sm font-semibold text-gray-700">계정 및 보안</h2>
    <button type="button" className="mt-2 flex w-full items-center justify-between rounded-lg bg-white px-4 py-4 text-left"
      onClick={() => void signIn('keycloak', { callbackUrl: '/auth?returnTo=settings' }, { kc_action: 'UPDATE_PASSWORD', prompt: 'login' })}>
      비밀번호 변경 <IoChevronForward aria-hidden className="text-gray-500" />
    </button>
    <button type="button" className="mt-2 flex w-full items-center justify-between rounded-lg bg-white px-4 py-4 text-left"
      onClick={() => void signIn('keycloak', {callbackUrl: '/auth?returnTo=settings'}, {kc_action: 'UPDATE_PROFILE', prompt: 'login'})}>
      복구 이메일 관리 <IoChevronForward aria-hidden className="text-gray-500" />
    </button>
    <p className="mt-2 px-2 text-sm text-gray-600">비밀번호를 찾을 때 사용할 이메일을 등록하고 받은 메일에서 인증해 주세요.</p>
  </section>;
}
