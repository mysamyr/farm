import { useModalStore } from '@game/client-core/store';
import { GameId } from '@game/shared/constants';
import type { MatchRecord } from '@game/shared/types';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { resetApp, t } from '../../test/harness.js';

import StatisticsModal from './StatisticsModal.js';

beforeEach(() => {
  resetApp();
  useModalStore.getState().showModal({ component: () => null });
});
const button = (name: string) => screen.getByRole('button', { name });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(button(name));
const match: MatchRecord = {
  id: 'match',
  gameId: GameId.farm,
  timestamp: 1000,
  durationMs: 500,
  winner: false,
  players: 2,
};

describe('StatisticsModal', () => {
  const s = t.statistics;

  const page = (items: MatchRecord[], total = items.length) =>
    Promise.resolve(Response.json({ items, total, page: 1, limit: 10 }));

  it('shows the selected game’s matches in server order', async () => {
    const fetch = vi.fn((url: string) =>
      url.includes('gameId=farm')
        ? page([{ ...match, id: 'newer', winner: true, autoWin: true }, match])
        : page([])
    );
    vi.stubGlobal('fetch', fetch);
    render(<StatisticsModal />);

    const matches = await screen.findAllByRole('listitem');
    expect(matches[0]!.textContent).toContain(s.win);
    expect(matches[0]!.textContent).toContain(s.autoWin);
    expect(matches[1]!.textContent).toContain(s.loss);
    // Single-player games have no match history.
    expect(screen.getAllByRole('option')).toHaveLength(2);

    type(s.selectGame, GameId.arena);
    await screen.findByText(s.noMatches);
    expect(fetch).toHaveBeenLastCalledWith(
      '/api/profile/statistics?gameId=arena&page=1&limit=10',
      expect.anything()
    );
  });

  it('pages through the history', async () => {
    const fetch = vi.fn((url: string) =>
      page([{ ...match, id: url.includes('page=2') ? 'second' : 'first' }], 11)
    );
    vi.stubGlobal('fetch', fetch);
    render(<StatisticsModal />);

    await screen.findByText('1 / 2');
    expect(button(s.previousPage)).toHaveProperty('disabled', true);
    click(s.nextPage);
    await screen.findByText('2 / 2');
    expect(button(s.nextPage)).toHaveProperty('disabled', true);
    expect(fetch).toHaveBeenLastCalledWith(
      '/api/profile/statistics?gameId=farm&page=2&limit=10',
      expect.anything()
    );
  });

  it('resets only after confirmation', async () => {
    const fetch = vi.fn((_url: string, init?: RequestInit) =>
      init?.method === 'DELETE'
        ? Promise.resolve(new Response(null, { status: 204 }))
        : page([match])
    );
    vi.stubGlobal('fetch', fetch);
    render(<StatisticsModal />);

    await screen.findByRole('listitem');
    click(s.reset);
    click(t.cancel);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(fetch).toHaveBeenCalledTimes(1);
    click(s.reset);
    click(s.resetConfirm);
    expect(fetch).toHaveBeenCalledWith('/api/profile/statistics', {
      method: 'DELETE',
    });
    await screen.findByText(s.noMatches);
    await waitFor(() =>
      expect(button(s.reset)).toHaveProperty('disabled', true)
    );
  });
});
