import { useModalStore } from '@game/client-core/store';
import { ERROR } from '@game/shared/constants';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LOCAL_STORAGE_KEY } from '../../constants/index.js';
import { resetApp, signIn, t } from '../../test/harness.js';

import ChangeNameModal from './ChangeNameModal.js';

beforeEach(() => {
  resetApp();
  useModalStore.getState().showModal({ component: () => null });
});

const isOpen = () => useModalStore.getState().open;
const button = (name: string) => screen.getByRole('button', { name });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(button(name));

describe('ChangeNameModal', () => {
  const NAME = t.changeName.placeholder;
  const respond = (status: number, body: object) =>
    vi.stubGlobal('fetch', () =>
      Promise.resolve(Response.json(body, { status }))
    );

  it('suggests the name used before accounts', () => {
    signIn(null);
    localStorage.setItem(LOCAL_STORAGE_KEY.LEGACY_USERNAME, 'Old');
    render(<ChangeNameModal />);

    expect(screen.getByLabelText(NAME)).toHaveProperty('value', 'Old');
  });

  it('rejects names of the wrong length', () => {
    render(<ChangeNameModal />);

    type(NAME, ' a ');
    expect(screen.getByRole('alert').textContent).toBe(
      t.errors.userNameTooShort
    );
    type(NAME, 'a'.repeat(17));
    expect(screen.getByRole('alert').textContent).toBe(
      t.errors.userNameTooLong
    );
    expect(button(t.changeName.save)).toHaveProperty('disabled', true);
  });

  it('closes after saving', async () => {
    respond(200, { id: 'user', username: 'Bob' });
    render(<ChangeNameModal />);

    type(NAME, 'Bob');
    click(t.changeName.save);

    await vi.waitFor(() => expect(isOpen()).toBe(false));
  });

  it('stays open with the reason when saving fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    respond(409, { error: ERROR.NO_USERNAME });
    render(<ChangeNameModal />);

    click(t.changeName.save);
    expect(await screen.findByText(t.errors[ERROR.NO_USERNAME])).toBeTruthy();

    respond(500, {});
    click(t.changeName.save);
    expect(await screen.findByText(t.errors.usernameSaveFailed)).toBeTruthy();
    expect(isOpen()).toBe(true);
  });
});
