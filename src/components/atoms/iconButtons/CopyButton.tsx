import ActionIconButton from '../button/ActionIconButton';

export interface ICopyButtonProps {
  onClick: () => void;
}

const CopyButton = ({ onClick }: ICopyButtonProps) => {
  return <ActionIconButton action="copy" label="코드 복사" onClick={onClick} />;
};

export default CopyButton;
