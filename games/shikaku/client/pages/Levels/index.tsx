import { Button } from '@game/client-core/components';

import { IconButton } from '../../components/Icon.js';
import { PageHeader } from '../../components/PageHeader.js';
import { useShikakuTranslation } from '../../hooks/useShikakuTranslation.js';
import appStyle from '../../styles/Shikaku.module.css';
import type { Level, Progress } from '../../types/index.js';

import style from './index.module.css';

interface LevelsPageProps {
  levels: Level[];
  progress: Progress;
  customLevels: Level[];
  customLevelsUnavailable: boolean;
  onPlay: (level: Level) => void;
  onCreate: () => void;
  onEdit: (level: Level) => void;
  onDelete: (level: Level) => void;
  onExit: () => void;
  onResetProgress: () => void;
}

export function LevelsPage({
  levels,
  progress,
  customLevels,
  customLevelsUnavailable,
  onPlay,
  onCreate,
  onEdit,
  onDelete,
  onExit,
  onResetProgress,
}: LevelsPageProps) {
  const t = useShikakuTranslation();
  return (
    <section id="levels-view" aria-labelledby="levels-heading">
      <PageHeader
        backLabel={t.back}
        onBack={onExit}
        onResetProgress={onResetProgress}
      />
      <h2 id="levels-heading" tabIndex={-1}>
        {t.levels}
      </h2>
      <div className={style.levelGrid}>
        {levels.map((level, index) => (
          <Button
            key={level.id}
            className={`${style.levelButton}${progress.completed.has(level.id) ? ` ${style.completed}` : ''}`}
            type="button"
            disabled={!progress.unlocked.has(level.id)}
            title={level.name}
            aria-label={t.level(level.name)}
            onClick={() => onPlay(level)}
          >
            {index + 1}
          </Button>
        ))}
      </div>
      <h2>{t.customLevels}</h2>
      <ul className={style.customLevelList}>
        {customLevels.map(level => (
          <li className={style.customLevelItem} key={level.id}>
            <div className={style.customLevelDetails}>
              <div className={style.customLevelName}>{level.name}</div>
              <div className={style.customLevelSize}>
                {level.width} x {level.height}
              </div>
            </div>
            <div className={style.customLevelActions}>
              <IconButton
                icon="play"
                label={t.playLevel(level.name)}
                onClick={() => onPlay(level)}
              />
              <IconButton
                icon="edit"
                label={t.editNamedLevel(level.name)}
                onClick={() => onEdit(level)}
              />
              <IconButton
                icon="delete"
                label={t.deleteNamedLevel(level.name)}
                onClick={() => onDelete(level)}
              />
            </div>
          </li>
        ))}
      </ul>
      <div className={appStyle.controls}>
        <Button
          type="button"
          onClick={onCreate}
          disabled={customLevelsUnavailable}
        >
          {t.createLevel}
        </Button>
      </div>
    </section>
  );
}
