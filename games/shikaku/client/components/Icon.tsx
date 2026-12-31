import { Button } from '@game/client-core/components';
import { ButtonVariant } from '@game/client-core/constants';

import styles from '../styles/Shikaku.module.css';

export type IconName =
  'arrowLeft' | 'arrowRight' | 'delete' | 'edit' | 'play' | 'reset';

export function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, string> = {
    arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
    arrowRight: 'M5 12h14M12 5l7 7-7 7',
    delete: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
    edit: 'm16 3 5 5L8 21H3v-5L16 3Zm-3 3 5 5',
    play: 'm8 4 12 8-12 8V4Z',
    reset: 'M3 10a9 9 0 1 1 1 8M3 3v7h7',
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={paths[name]} />
    </svg>
  );
}

export function IconButton({
  icon,
  label,
  onClick,
  id,
  autoFocus,
  className,
  disabled,
}: {
  icon: IconName;
  label: string;
  onClick: () => void;
  id?: string;
  autoFocus?: boolean;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <Button
      variant={ButtonVariant.ICON}
      className={`${styles.iconButton}${className ? ` ${className}` : ''}`}
      id={id}
      type="button"
      aria-label={label}
      title={label}
      autoFocus={autoFocus}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name={icon} />
    </Button>
  );
}
