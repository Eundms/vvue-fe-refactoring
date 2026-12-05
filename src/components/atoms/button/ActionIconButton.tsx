import Link from 'next/link';
import { IoAddOutline, IoClipboardOutline, IoReloadOutline, IoCreateOutline, IoDocumentTextOutline, IoTrashOutline } from 'react-icons/io5';

const icons = { add: IoAddOutline, copy: IoClipboardOutline, reload: IoReloadOutline, edit: IoCreateOutline, view: IoDocumentTextOutline, delete: IoTrashOutline };

type Props = { label: string; action: keyof typeof icons } & ({ href: string } | { onClick: () => void });

export default function ActionIconButton(props: Props) {
  const shared = {
    'aria-label': props.label,
    title: props.label,
    className: 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg p-0 text-white ' +
      (props.action === 'delete' ? 'bg-[#FF6D6D] hover:bg-[#FF4343]' : 'bg-[#5CA0FF] hover:bg-[#006BFF]'),
  };
  const Icon = icons[props.action];
  const icon = <Icon size={20} aria-hidden="true" />;
  return 'href' in props
    ? <Link {...shared} href={props.href}>{icon}</Link>
    : <button {...shared} type="button" onClick={props.onClick}>{icon}</button>;
}
