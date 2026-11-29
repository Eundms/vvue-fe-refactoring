import type { ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import couple from 'assets/defaultMainImg.png';

export const invitePrimaryButton = 'w-full rounded-lg bg-navy-400 py-3 text-lg text-white hover:bg-navy-600 disabled:opacity-60';
export const inviteSecondaryButton = 'mt-1 w-full py-2 text-sm text-gray-600 underline underline-offset-4';

export default function InviteLayout({title, description, children, homeAction}: {
  title: string; description: string; children: ReactNode; homeAction?: ReactNode;
}) {
  return (
    <main className="flex h-full min-h-0 overflow-y-auto flex-col bg-white text-gray-900" style={{fontFamily: 'Pretendard, sans-serif'}}>
      <header className="relative border-b border-gray-200 py-4 text-center text-xl" style={{fontFamily: 'Jua, sans-serif'}}>
        {homeAction || <Link href="/main" className="absolute left-4 text-base text-navy-700">홈으로</Link>}
        부부 연결하기
      </header>
      <section className="flex flex-1 flex-col items-center justify-center px-6 py-6 text-center">
        <div className="relative h-36 w-40 overflow-hidden" aria-hidden="true">
          <Image src={couple} alt="" fill sizes="160px" className="object-cover object-[50%_67%]" />
        </div>
        <h1 className="mt-5 text-2xl" style={{fontFamily: 'Jua, sans-serif'}}>
          {title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-gray-700">
          {description}
        </p>
      </section>
      <div className="shrink-0 w-full px-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </main>
  );
}
