import { useModalStore, useRoomsStore } from '@game/client-core/store';
import { ERROR, EVENTS, GameId } from '@game/shared/constants';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { fakeSocket } from '../../../../../test/fake-socket.js';
import { createRoom, resetApp, t } from '../../test/harness.js';

import CreateProtectedRoomModal from './CreateProtectedRoomModal.js';

beforeEach(() => {
  resetApp();
  useModalStore.getState().showModal({ component: () => null });
});

const isOpen = () => useModalStore.getState().open;
const button = (name: string) => screen.getByRole('button', { name });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(button(name));
const acknowledge = (event: string, response: object) =>
  act(() => fakeSocket.acknowledge(event, response));

describe('CreateProtectedRoomModal', () => {
  const { nameLabel, passwordLabel, create } = t.protectedRoom;
  const open = () =>
    render(<CreateProtectedRoomModal game={GameId.farm} defaultName="Barn" />);

  it('creates a room and keeps the form after a refusal', () => {
    open();
    type(nameLabel, ' Mill ');
    type(passwordLabel, 'secret');
    click(create);

    expect(fakeSocket.sent(EVENTS.ROOM_CREATE)).toEqual([
      { game: GameId.farm, name: 'Mill', password: 'secret' },
    ]);
    expect(button(create)).toHaveProperty('disabled', true);
    acknowledge(EVENTS.ROOM_CREATE, {
      ok: false,
      error: ERROR.ALREADY_IN_ROOM,
    });
    expect(screen.getByText(t.errors[ERROR.ALREADY_IN_ROOM])).toBeTruthy();
    expect(isOpen()).toBe(true);

    click(create);
    acknowledge(EVENTS.ROOM_CREATE, { ok: true });
    expect(isOpen()).toBe(false);
  });

  it('explains invalid input', () => {
    useRoomsStore.setState({ rooms: [createRoom({ name: 'Taken' })] });
    open();

    type(nameLabel, 'Taken');
    expect(screen.getByText(t.errors[ERROR.ROOM_NAME_TAKEN])).toBeTruthy();
    type(nameLabel, 'ab');
    expect(screen.getByText(t.errors.roomNameTooShort)).toBeTruthy();
    type(nameLabel, 'a'.repeat(26));
    expect(screen.getByText(t.errors.roomNameTooLong)).toBeTruthy();
    type(passwordLabel, 'abc');
    expect(screen.getByText(t.errors.roomPasswordTooShort)).toBeTruthy();
    type(passwordLabel, 'a'.repeat(21));
    expect(screen.getByText(t.errors.roomPasswordTooLong)).toBeTruthy();
    expect(button(create)).toHaveProperty('disabled', true);
  });
});
