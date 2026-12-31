import { LanguageCode } from '@game/client-core/constants';
import { describe, expect, it } from 'vitest';

import { EffectId, SKILLS, SkillId } from '../../shared/index.js';

import { getArenaTranslations } from '../i18n/index.js';

import {
  formatEffectValue,
  getEffectIcon,
  getSkillAppliedEffects,
  getSkillCooldownText,
  getSkillEffects,
  getSkillIcon,
  getSkillName,
} from './index.js';

const { game: t } = getArenaTranslations(LanguageCode.EN);
const describeSkill = (id: SkillId) =>
  getSkillEffects(
    SKILLS[id],
    t.skillEffectLabels,
    t.statLabels,
    t.effects,
    t.util
  );

describe('skill texts', () => {
  it.each(Object.values(SkillId))('describes %s completely', id => {
    const effects = describeSkill(id);

    expect(effects.length).toBeGreaterThan(0);
    // A leftover {placeholder} means a value was not filled in.
    expect(effects.join(' ')).not.toMatch(/[{}]|undefined/);
    expect(getSkillName(id, t.skillNames)).toBeTruthy();
    expect(getSkillIcon(id)).toBeTruthy();
  });

  it('shows a cooldown only for skills that are used', () => {
    const cooldown = (id: SkillId) =>
      getSkillCooldownText(SKILLS[id], t.skillEffectLabels);

    expect(cooldown(SkillId.heal)).toContain(
      String((SKILLS[SkillId.heal] as { cooldown: number }).cooldown)
    );
    expect(cooldown(SkillId.strong)).toBeNull();
  });

  it('lists the effects a skill applies', () => {
    expect(getSkillAppliedEffects(SKILLS[SkillId.viper_strike])).toEqual([
      EffectId.poison,
    ]);
    expect(getSkillAppliedEffects(SKILLS[SkillId.attack])).toEqual([]);
  });

  it('falls back for unknown skills and effects', () => {
    expect(getSkillName('new_skill' as SkillId, t.skillNames)).toBe(
      'new skill'
    );
    expect(getSkillIcon('new_skill' as SkillId)).toBe('✨');
    expect(getEffectIcon('new' as EffectId)).toBe('✨');
    expect(formatEffectValue('{value}%', 5)).toBe('5%');
  });
});
