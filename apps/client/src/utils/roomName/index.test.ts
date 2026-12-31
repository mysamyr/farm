import { LanguageCode } from '@game/client-core/constants';
import { describe, expect, it, vi } from 'vitest';

import { generateRoomName, isValidRoomName } from '../index.js';

describe('room names', () => {
  it.each(Object.values(LanguageCode))(
    'always fit the limits in %s',
    language => {
      for (let step = 0; step < 1; step += 0.01) {
        vi.spyOn(Math, 'random').mockReturnValue(step);
        const name = generateRoomName(language);
        expect(isValidRoomName(name), name).toBe(true);
      }
    }
  );

  it('add a number once a name is taken', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const name = generateRoomName(LanguageCode.EN);

    expect(generateRoomName(LanguageCode.EN, [name])).toBe(`${name} 2`);
    expect(generateRoomName(LanguageCode.EN, [name, `${name} 2`])).toBe(
      `${name} 3`
    );
    expect(generateRoomName('xx' as LanguageCode)).toBe(name);
  });
});
