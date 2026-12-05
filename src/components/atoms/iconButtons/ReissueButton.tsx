import ActionIconButton from '../button/ActionIconButton';

export interface IReissueButtonProps {
  onClick: () => void;
}

const ReissueButton = ({ onClick }: IReissueButtonProps) => {
  return <ActionIconButton action="reload" label="코드 재발급" onClick={onClick} />;
};

export default ReissueButton;
