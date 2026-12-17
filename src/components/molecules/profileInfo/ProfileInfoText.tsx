interface ProfileInfoTextProps {
  nickname?: string;
  email?: string;
  statusMessage?: string | null;
}

export default function ProfileInfoText({ nickname, email, statusMessage }: ProfileInfoTextProps) {
  return (
    <div className="min-w-0 flex-1">
      <p className="truncate text-base font-semibold leading-5">{nickname}</p>
      <p className="truncate text-xs leading-4 text-gray-700">{email}</p>
      {statusMessage && <p className="truncate text-sm leading-5">{statusMessage}</p>}
    </div>
  );
}
