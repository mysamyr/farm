import { useModalStore } from '@game/client-core/store';
import { GameId } from '@game/shared/constants';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { resetApp, t } from '../../test/harness.js';
import { recordMatch } from '../../utils/index.js';

import StatisticsModal from './StatisticsModal.js';

beforeEach(() => {
  resetApp();
  useModalStore.getState().showModal({ component: () => null });
});
const button = (name: string) => screen.getByRole('button', { name });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(button(name));

describe('StatisticsModal', () => {
  const s = t.statistics;

  it('shows matches per game, newest first', () => {
    recordMatch(GameId.farm, { winner: true, players: 2 });
    recordMatch(GameId.farm, { winner: false, players: 3, autoWin: true });
    render(<StatisticsModal />);

    const matches = screen.getAllByRole('listitem');
    expect(matches[0]!.textContent).toContain(s.loss);
    expect(matches[0]!.textContent).toContain(s.autoWin);
    expect(matches[1]!.textContent).toContain(s.win);
    // Single-player games have no match history.
    expect(screen.getAllByRole('option')).toHaveLength(2);

    type(s.selectGame, GameId.arena);
    expect(screen.getByText(s.noMatches)).toBeTruthy();
  });

  it('resets only after confirmation', () => {
    recordMatch(GameId.farm, { winner: true, players: 2 });
    render(<StatisticsModal />);

    click(s.reset);
    click(t.cancel);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    click(s.reset);
    click(s.resetConfirm);
    expect(screen.getByText(s.noMatches)).toBeTruthy();
    expect(button(s.reset)).toHaveProperty('disabled', true);
  });
});
