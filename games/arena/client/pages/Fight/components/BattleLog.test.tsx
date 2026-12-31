import { LanguageCode } from '@game/client-core/constants';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import {
  ActionTarget,
  EffectId,
  LogEffectKind,
  SkillId,
} from '../../../../shared/index.js';
import { getArenaTranslations } from '../../../i18n/index.js';

import BattleLog from './BattleLog.js';

const { game: t } = getArenaTranslations(LanguageCode.EN);

it('lists the steps, newest first', () => {
  const step = (number: number, value: number) => ({
    step: number,
    playerId: 'me',
    playerName: 'Player me',
    skillId: SkillId.attack,
    targetId: 'ben',
    targetName: 'Player ben',
    effects: [
      {
        kind: LogEffectKind.damage,
        target: ActionTarget.opponent,
        value,
        isCrit: false,
      } as const,
      {
        kind: LogEffectKind.apply_status,
        target: ActionTarget.opponent,
        status: EffectId.poison,
        value: 5,
        duration: 3,
      } as const,
    ],
  });
  render(<BattleLog steps={[step(1, 11), step(2, 22)]} />);

  fireEvent.click(screen.getByText(t.battleLog.title));

  const rows = screen.getAllByText(/11|22/).map(row => row.textContent);
  expect(rows).toHaveLength(2);
  expect(rows[0]).toContain('22');
  expect(document.body.textContent).not.toMatch(/\{\w+\}/);
});
