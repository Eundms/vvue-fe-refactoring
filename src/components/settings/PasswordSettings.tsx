'use client';
import { signIn } from 'next-auth/react';
import { IoChevronForward } from 'react-icons/io5';

export default function PasswordSettings() {
  return <section className="mb-6">
    <h2 className="px-4 text-sm font-semibold text-gray-700">계정 및 보안</h2>
    <button type="button" className="mt-2 flex w-full items-center justify-between rounded-xl bg-white px-4 py-4 text-left"
      onClick={() => void signIn('keycloak', { callbackUrl: '/auth?returnTo=settings' }, { kc_action: 'UPDATE_PASSWORD', prompt: 'login' })}>
      비밀번호 변경 <IoChevronForward aria-hidden className="text-gray-500" />
    </button>
  </section>;
}
