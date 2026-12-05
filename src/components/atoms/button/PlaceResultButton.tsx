export default function PlaceResultButton({ name, address, onClick }: {
  name: string; address?: string | null; onClick: () => void;
}) {
  return <button type="button" className="block min-h-[44px] w-full px-2 py-2 text-left" onClick={onClick}>
    <span className="block truncate text-sm font-semibold">{name}</span>
    {address && <span className="block truncate text-xs text-gray-600">{address}</span>}
  </button>;
}
