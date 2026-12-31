import { useIdentityStore } from '@game/client-core/store';
import { ERROR } from '@game/shared/constants';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { resetApp, t } from '../../../test/harness.js';

import { UsernameField } from './UsernameField.js';

beforeEach(resetApp);

const input = () => screen.getByLabelText(t.changeName.title);
const button = () => screen.getByRole('button', { name: t.changeName.save });
const type = (value: string) =>
  fireEvent.change(input(), { target: { value } });
const respond = (status: number, body: object) =>
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json(body, { status }))
  );

describe('UsernameField', () => {
  it('saves only a changed, valid name', () => {
    render(<UsernameField />);
    expect(input()).toHaveProperty('value', 'Anna');
    expect(button()).toHaveProperty('disabled', true);

    type('a');
    expect(screen.getByRole('alert').textContent).toBe(
      t.errors.userNameTooShort
    );
    expect(button()).toHaveProperty('disabled', true);

    type('Bob');
    expect(button()).toHaveProperty('disabled', false);
  });

  it('confirms a saved name', async () => {
    respond(200, { id: 'user', username: 'Bob' });
    render(<UsernameField />);

    type('Bob');
    fireEvent.click(button());

    expect(await screen.findByText(t.changeName.saved)).toBeTruthy();
    expect(useIdentityStore.getState().identity?.username).toBe('Bob');
    expect(button()).toHaveProperty('disabled', true);
  });

  it('keeps the draft when the name is taken', async () => {
    respond(409, { error: ERROR.USERNAME_TAKEN });
    render(<UsernameField />);

    type('Bob');
    fireEvent.click(button());

    expect(
      await screen.findByText(t.errors[ERROR.USERNAME_TAKEN])
    ).toBeTruthy();
    expect(input()).toHaveProperty('value', 'Bob');
  });
});
