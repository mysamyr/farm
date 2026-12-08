import type { ReactElement } from 'react';

import { Link } from 'react-router-dom';

import styles from './BackButton.module.css';

type BackButtonProps = {
  label: string;
} & (
  | { to: string; onClick?: () => void }
  | { to?: never; onClick: () => void }
);

export default function BackButton({
  label,
  to,
  onClick,
}: BackButtonProps): ReactElement {
  const content = (
    <>
      <span className={styles.arrow} aria-hidden="true">
        ←
      </span>
      {label}
    </>
  );

  return to !== undefined ? (
    <Link to={to} className={styles.back} onClick={onClick}>
      {content}
    </Link>
  ) : (
    <button type="button" className={styles.back} onClick={onClick}>
      {content}
    </button>
  );
}
