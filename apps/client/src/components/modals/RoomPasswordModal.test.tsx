import { useModalStore } from '@game/client-core/store';
import { ERROR, EVENTS } from '@game/shared/constants';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { fakeSocket } from '../../../../../test/fake-socket.js';
import { resetApp, snackbar, t } from '../../test/harness.js';

import RoomPasswordModal from './RoomPasswordModal.js';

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

describe('RoomPasswordModal', () => {
  const { passwordLabel, join } = t.protectedRoom;

  function submit(): void {
    render(<RoomPasswordModal roomId="room" roomName="Barn" />);
    type(passwordLabel, 'secret');
    click(join);
  }

  it('lets the player try again after a wrong password', () => {
    submit();
    expect(fakeSocket.sent(EVENTS.ROOM_JOIN)).toEqual([
      { roomId: 'room', password: 'secret' },
    ]);

    acknowledge(EVENTS.ROOM_JOIN, {
      ok: false,
      error: ERROR.WRONG_ROOM_PASSWORD,
    });
    expect(screen.getByText(t.errors[ERROR.WRONG_ROOM_PASSWORD])).toBeTruthy();
    expect(isOpen()).toBe(true);
    click(join);
    acknowledge(EVENTS.ROOM_JOIN, { ok: true });
    expect(isOpen()).toBe(false);
  });

  it('closes when joining is impossible', () => {
    submit();
    acknowledge(EVENTS.ROOM_JOIN, { ok: false, error: ERROR.CANNOT_START });

    expect(isOpen()).toBe(false);
    expect(snackbar()).toBe(t.errors[ERROR.CANNOT_START]);
  });
});
