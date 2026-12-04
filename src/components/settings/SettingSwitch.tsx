import styles from './switch.module.css';

export default function SettingSwitch({label, checked, disabled, onChange}: {
  label: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void;
}) {
  return <button type="button" role="switch" aria-checked={checked} disabled={disabled}
    className={styles.row} onClick={() => onChange(!checked)}>
    <span>{label}</span><span className={styles.track} aria-hidden="true"><span /></span>
  </button>;
}
