import Link from 'next/link';
import { IoAddOutline, IoClipboardOutline, IoReloadOutline, IoCreateOutline, IoDocumentTextOutline, IoPencilOutline, IoTrashOutline } from 'react-icons/io5';

const icons = { add: IoAddOutline, copy: IoClipboardOutline, reload: IoReloadOutline, edit: IoCreateOutline, pencil: IoPencilOutline, view: IoDocumentTextOutline, delete: IoTrashOutline };

type Props = { label: string; action: keyof typeof icons; compact?: boolean } & ({ href: string } | { onClick: () => void });

export default function ActionIconButton(props: Props) {
  const shared = {
    'aria-label': props.label,
    title: props.label,
    className: props.compact ? 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-navy-700' :
      'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg p-0 text-white ' +
      (props.action === 'delete' ? 'bg-[#FF6D6D] hover:bg-[#FF4343]' : 'bg-[#5CA0FF] hover:bg-[#006BFF]'),
  };
  const Icon = icons[props.action];
  const icon = props.compact
    ? <span className="grid h-7 w-7 place-items-center rounded-lg bg-navy-50"><Icon size={16} aria-hidden="true" /></span>
    : <Icon size={20} aria-hidden="true" />;
  return 'href' in props
    ? <Link {...shared} href={props.href}>{icon}</Link>
    : <button {...shared} type="button" onClick={props.onClick}>{icon}</button>;
}
