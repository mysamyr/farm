import { Button, HelpModal, Modal } from '@game/client-core/components';

import { useShikakuTranslation } from '../../i18n/index.js';
import type { Level } from '../../types/index.js';

import styles from './dialogs.module.css';

export function ShikakuHelpModal() {
  const t = useShikakuTranslation();
  return (
    <HelpModal title={t.help}>
      <ol className={styles.rules}>
        {t.rules.map(rule => (
          <li key={rule}>{rule}</li>
        ))}
      </ol>
    </HelpModal>
  );
}

export function GameDialogs({
  won,
  nextLevel,
  onBackToLevels,
  onReplay,
  onNext,
}: {
  won: boolean;
  nextLevel: Level | null;
  onBackToLevels: () => void;
  onReplay: () => void;
  onNext: () => void;
}) {
  const t = useShikakuTranslation();
  return (
    <Modal open={won} ariaLabel={t.complete} closeOnEscape={false} lockScroll>
      <div className={styles.content}>
        <h2>{t.complete}</h2>
        <div className={styles.actions}>
          <Button onClick={onBackToLevels}>{t.levels}</Button>
          <Button onClick={onReplay}>{t.replay}</Button>
          {nextLevel && <Button onClick={onNext}>{t.next}</Button>}
        </div>
      </div>
    </Modal>
  );
}
