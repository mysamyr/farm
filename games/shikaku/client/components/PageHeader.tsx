import { BackButton, Button } from '@game/client-core/components';
import { ButtonVariant } from '@game/client-core/constants';

import { useShikakuTranslation } from '../hooks/useShikakuTranslation.js';
import styles from '../styles/Shikaku.module.css';

export function PageHeader({
  headingId,
  title,
  backLabel,
  onBack,
  onResetProgress,
}: {
  headingId?: string;
  title?: string;
  backLabel?: string;
  onBack?: () => void;
  onResetProgress?: () => void;
}) {
  const t = useShikakuTranslation();
  return (
    <header className={styles.pageHeader}>
      {onBack && <BackButton label={backLabel ?? t.back} onClick={onBack} />}
      {title && (
        <h1 id={headingId} tabIndex={-1}>
          {title}
        </h1>
      )}
      <div className={styles.headerActions}>
        {onResetProgress && (
          <Button
            type="button"
            variant={ButtonVariant.SECONDARY}
            onClick={onResetProgress}
          >
            {t.reset}
          </Button>
        )}
      </div>
    </header>
  );
}
