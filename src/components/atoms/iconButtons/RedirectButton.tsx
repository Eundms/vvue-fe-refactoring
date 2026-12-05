'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { IoArrowBack } from 'react-icons/io5';

type Props = { label?: string; className?: string } & (
  { href: string; onClick?: never } | { href?: never; onClick?: () => void }
);

export function RedirectButton({ href, onClick, label = '뒤로 가기', className = '' }: Props) {
  const router = useRouter();
  const attrs = { 'aria-label': label, className: `inline-flex h-11 w-11 shrink-0 items-center justify-center text-gray-900 ${className}` };
  const icon = <IoArrowBack size={20} aria-hidden="true" />;
  return href ? <Link href={href} {...attrs}>{icon}</Link>
    : <button type="button" onClick={onClick ?? (() => router.back())} {...attrs}>{icon}</button>;
}
