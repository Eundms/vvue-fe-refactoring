import FontSelector from '@components/atoms/fontSelector/FontSelector';
import {MailboxEntry} from '../../../app/myvvue/letters/Entries';
interface IProfileInfoText {
  nickname: string | undefined;
  statusMessage: string;
  birthday: string | undefined;
  email: string | undefined;
}

const ProfileInfoText = ({ nickname, birthday, statusMessage, email }: IProfileInfoText) => {
  return (
    <div className="min-w-0 break-words">
      <div className='flex flex-wrap items-center gap-x-1'>
        <FontSelector variant="title">{nickname}</FontSelector>
        <MailboxEntry/>
      </div>
      <div>
        <FontSelector variant="caption">{email}</FontSelector>
        {birthday && <p className="text-sm">생일 {birthday.replaceAll('-', '. ')}</p>}
        {statusMessage && <p className="break-words text-sm">{statusMessage}</p>}
      </div>
    </div>
  );
};

export default ProfileInfoText;
