import { LanguageCode } from '@game/client-core/constants';

import {
  GAME_RULES,
  REQUIRED_ACTIVE_COUNT,
  REQUIRED_HEALING_COUNT,
} from '../../shared/index.js';

import type { ArenaHelpTranslation, ArenaTranslation } from './types.js';

export type * from './types.js';

const en: { game: ArenaTranslation; help: ArenaHelpTranslation } = {
  game: {
    name: 'Arena',
    shortDescription: 'Choose skills and duel in a turn-based arena.',
    statLabels: {
      hp: '❤️ HP',
      armor: '🛡️ Armor',
      attack: '⚔️ Attack',
      crit: '🎯 Crit',
      dodge: '💨 Evade',
    },
    effects: {
      regeneration: {
        name: 'Regeneration',
        description: 'Restore HP at the end of your turn.',
        value: {
          badge: '{value}',
          description: 'Currently restores {value} HP per turn.',
        },
      },
      resistance: {
        name: 'Resistance',
        description:
          'Block new Bleed, Poison, and Ignition, and reduce incoming direct damage. Does not remove effects already applied.',
        value: {
          badge: '{value}%',
          description: 'Currently reduces incoming direct damage by {value}%.',
        },
      },
      thorns: {
        name: 'Thorns',
        description: 'Reflect a portion of direct damage back to the attacker.',
        value: {
          badge: '{value}%',
          description: 'Currently reflects {value}% of direct damage.',
        },
      },
      leech: {
        name: 'Leech',
        description: 'Heal a portion of the direct damage you deal.',
        value: {
          badge: '{value}%',
          description:
            'Currently restores {value}% of direct damage dealt as HP.',
        },
      },
      poison: {
        name: 'Poison',
        description: 'Take a fixed amount of damage each turn.',
        value: {
          badge: '{value}',
          description: 'Currently deals {value} damage per turn.',
        },
      },
      ignition: {
        name: 'Ignition',
        description:
          'Take fire damage at the end of your turn. Damage increases by its base amount each consecutive tick, up to 20. Reapplication refreshes duration without resetting progression. Removal or expiry resets it.',
        value: {
          badge: '{value}',
          description: 'Next tick deals {value} fire damage.',
        },
      },
      bleed: {
        name: 'Bleed',
        description: 'Damage each turn is based on current HP (minimum 5).',
        value: {
          badge: '{value}%',
          description: 'Deals {value}% of current HP per turn (minimum 5).',
        },
      },
      stun: {
        name: 'Stun',
        description:
          'Cannot use skills (only Skip). Skill cooldowns do not tick down.',
      },
      pierce: {
        name: 'Pierce',
        description:
          "Ignore all of the opponent's Armor and reduce Thorns damage received in return by 50%.",
      },
      reflection: {
        name: 'Reflection',
        description:
          'Redirect incoming debuffs (Bleed, Poison, Ignition, Stun, and stat reductions) to the attacker, with the same values and duration. Does not bounce twice.',
      },
      berserk: {
        name: 'Berserk',
        description:
          'Increase total damage dealt based on current HP: 5% at 51-75%, 10% at 26-50%, 20% at 11-25%, and 30% at 10% or less.',
      },
      aegis: {
        name: 'Aegis',
        description:
          'Reduce the duration of newly applied debuffs by 1 turn (minimum 1) and increase the duration of newly applied buffs by 1 turn.',
      },
    },
    skillNames: {
      attack: 'Attack',
      skip: 'Skip',
      bleed_strike: 'Bleed Strike',
      viper_strike: 'Viper Strike',
      knockback: 'Knockback',
      corrosion: 'Corrosion',
      ignite: 'Ignite',
      heal: 'Heal',
      regeneration: 'Regeneration',
      resistance: 'Magic Shield',
      cleanse: 'Cleanse',
      meditation: 'Meditation',
      rage: 'Rage',
      raise_shield: 'Raise Shield',
      spiked_armor: 'Spiked Armor',
      reflect: 'Reflect',
      vampiric_strike: 'Vampiric Strike',
      bash_strike: 'Bash Strike',
      toughened: 'Toughened',
      plating: 'Plating',
      assassin: 'Assassin',
      strong: 'Strong',
      fanatic: 'Fanatic',
      thorns: 'Thorns',
      leech: 'Leech',
      pierce: 'Pierce',
      berserk: 'Berserk',
      aegis: 'Aegis',
    },
    skillEffectLabels: {
      damage: 'Deal {value} damage',
      heal: 'Heal for {value}',
      lifesteal: 'Lifesteal {value}',
      cleanse: 'Cleanse all negative effects',
      reduceCooldowns: 'Reduce all your cooldowns by {amount}',
      applyStatus: 'Apply {status}{value}{duration}',
      modifyStat: '{sign}{value} {stat} to {target}{duration}',
      durationTurns: 'for {turns} turns',
      durationPassive: '(passive)',
      cooldown: 'Cooldown: {cooldown}',
      noEffects: 'Skip turn',
      valueCurrentHp: "{percent}% of {actor}'s current HP",
      valueMaxHp: '{percent}% of {actor} max HP',
      valueStat: '{percent}% of {actor} {stat}',
      valueDamageDealt: '{percent}% of damage',
    },
    skillInfoLabel: 'Skill info',
    preparation: {
      activeSkillsLabel: 'Active Skills',
      healingSkillsLabel: 'Healing Skills',
      passiveSkillsLabel: 'Passive Skills',
      activeSkillsFull: 'Active skill slots are full',
      healingSkillFull: 'Healing skill slot is full',
      passiveSkillsFull: 'Passive skill slots are full',
      waitingForOpponent: 'Waiting for opponent to select skills...',
      waitingForPlayers: 'Waiting for players... {ready}/{total} ready',
      failedToReady: 'Failed to ready up',
      readyButton: 'Ready',
      resetButton: 'Reset',
      spectatorTitle: 'Fighter preparation',
      spectatorDescription:
        'Players are choosing their active, healing, and passive skills. Ready loadouts appear as soon as each fighter confirms their selection.',
      readyStatus: 'Ready',
      selectingStatus: 'Selecting skills',
      victoryTitle: '🎉 Victory!',
      victoryMessage: 'Opponent left the room. You win by default!',
      opponentLeftTitle: '😞 Opponent Left',
      opponentLeftMessage: 'The opponent has left the room.',
    },
    fight: {
      yourSkillsLabel: 'Skills',
      opponentTurnBadge: "Opponent's turn",
      gameOverBadge: 'Match Ended',
      failedToUseSkill: 'Failed to use skill',
      turnBadge: 'Turn',
      winnerBadge: 'Winner 🏆',
      targetBadge: '🎯 Target',
      eliminatedBadge: 'Eliminated',
      yourTurnPrompt: 'Your turn — attacking {target}. Pick a skill.',
      yourTurnNoTargetPrompt: 'Your turn — pick a skill.',
      stunnedPrompt: 'You are stunned — you can only Skip.',
      otherTurnPrompt: "{name}'s turn...",
      eliminatedPrompt: 'You were eliminated — spectating.',
      winnerPrompt: '{name} wins!',
      selectTargetHint: 'Tap an opponent to target them',
      opponentsLabel: 'Opponents',
      playerEliminated: '{name} was eliminated',
      battleLogShow: 'Show battle log',
      battleLogHide: 'Hide battle log',
    },
    battleLog: {
      title: 'Battle Log',
      noActionsYet: 'No actions yet.',
      turnLabel: 'Turn',
      used: 'used',
      row: '{target}: {message}',
      messages: {
        damage: '{value} damage{crit}',
        dodge: 'dodged',
        heal: '+{value} heal',
        lifesteal: '+{value} lifesteal',
        bleed: '-{value} bleed',
        poison: '-{value} poison',
        ignition: '-{value} fire damage',
        regeneration: '+{value} regeneration',
        thorns: '-{value} thorns',
        leech: '+{value} leech',
        cleanse: 'Cleansed negative effects',
        reduce_cooldowns: 'Reduced all own cooldowns by {value}',
        resist: 'resisted {status}',
        reflect: 'reflected debuffs',
        apply_status: 'applied {status}{value}{duration}',
        modify_stat: '{sign}{value} {stat}{duration}',
      },
      crit: ' (crit)',
      durationTurns: ' for {turns} turns',
      hpDetails: 'HP details',
      before: 'Before',
      after: 'After',
    },
    ruleLabels: {
      [GAME_RULES.ZERO_COOLDOWN]: 'Zero Cooldown at start',
      [GAME_RULES.PASSIVE_SKILL_COUNT]: 'Passive skills to select',
    },
    util: {
      self: 'Self',
      opponent: 'Opponent',
    },
  },
  help: {
    title: 'Game Goal',
    goal: "Reduce your opponent's HP to 0. Pick a loadout, then take turns using skills until one fighter falls.",
    statsHeader: 'Stats',
    statsIntro: 'Stats are the numbers that define your fighter in combat.',
    stats: {
      hp: 'Current health. The fight ends when it reaches 0.',
      attack: "Adds to the skill's base damage.",
      armor: 'Reduces incoming damage.',
      dodge: "Chance to ignore the opponent's action completely.",
      crit: 'Chance to double the total damage.',
    },
    skillsHeader: 'Skills',
    skillsIntro: `Before the fight, choose ${REQUIRED_ACTIVE_COUNT} active skills, ${REQUIRED_HEALING_COUNT} healing skill, and the number of passive skills set by the room rule. Attack and Skip are always available.`,
    activeSkills:
      'Active skills are used on your turn and have a cooldown. They can deal damage, apply effects, buff you, or weaken the opponent.',
    healingSkills:
      'Healing skills restore HP immediately and may apply Regeneration. They also have a cooldown.',
    passiveSkills:
      'Passive skills are always on. They change your stats or grant permanent effects.',
    effectsHeader: 'Effects',
    effectsIntro:
      'Effects are statuses on a fighter. Some last a number of turns; others stay for the whole fight (passives).',
    turnHeader: 'Turn processing',
    turnIntro: 'Each turn runs in a fixed order:',
    turnSteps: [
      'Cleanse (if the skill has it)',
      'Active heal',
      'Apply effects to yourself',
      'Apply stat changes to yourself',
      'Dodge check — if the opponent dodges, skip the rest of the attack',
      'Deal damage: minimum 1, then critical multiplier, Berserk multiplier, and resistance reduction',
      'Apply Thorns',
      'Apply lifesteal / Leech',
      'If the defender has Reflection, incoming debuffs (negative statuses and stat reductions) are redirected to the attacker',
      'Apply effects to the opponent',
      'Apply stat changes to the opponent',
      'Death check',
      'Process your active effects (DoT / Regeneration) — skip Bleed, Poison, Ignition, and Regeneration applied this turn. Ignition increases by its base damage each tick, up to 20 damage',
      'Death check',
      'Reset the cooldown of the skill you used',
      'Reduce other skill cooldowns (skipped if you are stunned)',
      'Apply end-of-turn cooldown reduction effects on self (for example, Meditation)',
      'Reduce duration of active effects (skipped for Bleed, Poison, Ignition, Stun, Regeneration, and stat reductions applied this turn)',
      'Next turn',
    ],
  },
};

const ua: { game: ArenaTranslation; help: ArenaHelpTranslation } = {
  game: {
    name: 'Арена',
    shortDescription: 'Обирай вміння та бийся в покроковій битві.',
    statLabels: {
      hp: '❤️ HP',
      armor: '🛡️ Броня',
      attack: '⚔️ Атака',
      crit: '🎯 Крит',
      dodge: '💨 Ухил',
    },
    effects: {
      regeneration: {
        name: 'Регенерація',
        description: 'Відновлює HP наприкінці вашого ходу.',
        value: {
          badge: '{value}',
          description: 'Зараз відновлює {value} HP за хід.',
        },
      },
      resistance: {
        name: 'Стійкість',
        description:
          'Блокує нові Кровотечу, Отруту та Займання і зменшує вхідну пряму шкоду. Не знімає вже накладені ефекти.',
        value: {
          badge: '{value}%',
          description: 'Зараз зменшує отриману пряму шкоду на {value}%.',
        },
      },
      thorns: {
        name: 'Шипи',
        description: 'Повертає частину прямої шкоди атакуючому.',
        value: {
          badge: '{value}%',
          description: 'Зараз повертає {value}% прямої шкоди.',
        },
      },
      leech: {
        name: 'Вампірик',
        description: 'Лікує частину прямої шкоди, яку ви завдаєте.',
        value: {
          badge: '{value}%',
          description:
            'Зараз відновлює HP у розмірі {value}% завданої прямої шкоди.',
        },
      },
      poison: {
        name: 'Отрута',
        description: 'Фіксована шкода щоходу.',
        value: {
          badge: '{value}',
          description: 'Зараз завдає {value} шкоди за хід.',
        },
      },
      ignition: {
        name: 'Займання',
        description:
          'Завдає шкоди вогнем наприкінці вашого ходу. Шкода збільшується на базове значення з кожним спрацюванням, максимум до 20. Повторне накладання оновлює тривалість без скидання прогресії. Зняття або завершення ефекту скидає її.',
        value: {
          badge: '{value}',
          description: 'Наступне спрацювання завдасть {value} шкоди вогнем.',
        },
      },
      bleed: {
        name: 'Кровотеча',
        description: 'Шкода щоходу залежить від поточного HP (мінімум 5).',
        value: {
          badge: '{value}%',
          description: 'Завдає {value}% від поточного HP за хід (мінімум 5).',
        },
      },
      stun: {
        name: 'Оніміння',
        description:
          'Не можна використовувати навички (лише Пропустити). Перезаряджання не зменшується.',
      },
      pierce: {
        name: 'Пробій',
        description:
          'Ігнорує всю Броню суперника та зменшує отриману у відповідь шкоду від Шипів на 50%.',
      },
      reflection: {
        name: 'Відбиття',
        description:
          'Перенаправляє вхідні дебафи (Кровотеча, Отрута, Займання, Оніміння та зниження статів) на атакуючого з тими самими значеннями і тривалістю. Не відбивається повторно.',
      },
      berserk: {
        name: 'Берсерк',
        description:
          'Збільшує загальну завдану шкоду залежно від поточного HP: 5% при 51-75%, 10% при 26-50%, 20% при 11-25% та 30% при 10% або менше.',
      },
      aegis: {
        name: 'Егіда',
        description:
          'Зменшує тривалість нових негативних ефектів на 1 хід (мінімум 1) і збільшує тривалість нових позитивних ефектів на 1 хід.',
      },
    },
    skillNames: {
      attack: 'Атака',
      skip: 'Пропустити',
      bleed_strike: 'Кровотеча',
      viper_strike: 'Укус гадюки',
      knockback: 'Відкидання',
      corrosion: 'Корозія',
      ignite: 'Підпалити',
      heal: 'Зцілення',
      regeneration: 'Регенерація',
      resistance: 'Магічний щит',
      cleanse: 'Очищення',
      meditation: 'Медитація',
      rage: 'Лють',
      raise_shield: 'Підняти щит',
      spiked_armor: 'Шипована броня',
      reflect: 'Відбиття',
      vampiric_strike: 'Удар вампіра',
      bash_strike: 'Удар молотом',
      toughened: 'Загартований',
      plating: 'Броньований',
      assassin: 'Асасин',
      strong: 'Сильний',
      fanatic: 'Фанатик',
      thorns: 'Шипи',
      leech: 'Вампірик',
      pierce: 'Пробій',
      berserk: 'Берсерк',
      aegis: 'Егіда',
    },
    skillEffectLabels: {
      damage: 'Завдати {value} шкоди',
      heal: 'Зцілити на {value}',
      lifesteal: 'Вкрасти {value}',
      cleanse: 'Очистити негативні ефекти',
      reduceCooldowns: 'Зменшити всі свої кулдауни на {amount}',
      applyStatus: 'Накласти {status}{value} {target} {duration}',
      modifyStat: '{sign}{value} {stat} {target}{duration}',
      durationTurns: 'на {turns} ходів',
      durationPassive: '(перманентно)',
      cooldown: 'Перезаряджання: {cooldown}',
      noEffects: 'Пропустити хід',
      valueCurrentHp: '{percent}% поточного HP {actor}',
      valueMaxHp: '{percent}% макс. HP {actor}',
      valueStat: '{percent}% {stat} {actor}',
      valueDamageDealt: '{percent}% від шкоди',
    },
    skillInfoLabel: 'Інформація про навичку',
    preparation: {
      activeSkillsLabel: 'Активні навички',
      healingSkillsLabel: 'Лікувальні навички',
      passiveSkillsLabel: 'Пасивні навички',
      activeSkillsFull: 'Слоти активних навичок заповнені',
      healingSkillFull: 'Слот лікувальної навички заповнений',
      passiveSkillsFull: 'Слоти пасивних навичок заповнені',
      waitingForOpponent: 'Очікуємо вибір навичок суперника...',
      waitingForPlayers: 'Очікуємо гравців... {ready}/{total} готові',
      failedToReady: 'Неможливо підтвердити готовність',
      readyButton: 'Готово',
      resetButton: 'Скинути',
      spectatorTitle: 'Підготовка бійців',
      spectatorDescription:
        'Гравці обирають активні, лікувальні та пасивні навички. Обраний набір з’явиться, щойно боєць підтвердить готовність.',
      readyStatus: 'Готовий',
      selectingStatus: 'Обирає навички',
      victoryTitle: '🎉 Перемога!',
      victoryMessage: 'Суперник покинув кімнату. Ви перемогли!',
      opponentLeftTitle: '😞 Суперник пішов',
      opponentLeftMessage: 'Суперник залишив кімнату.',
    },
    fight: {
      yourSkillsLabel: 'Навички',
      opponentTurnBadge: 'Хід суперника',
      gameOverBadge: 'Матч завершено',
      failedToUseSkill: 'Неможливо використати навичку',
      turnBadge: 'Хід',
      winnerBadge: 'Переможець 🏆',
      targetBadge: '🎯 Ціль',
      eliminatedBadge: 'Вибув',
      yourTurnPrompt: 'Ваш хід — ціль {target}. Оберіть навичку.',
      yourTurnNoTargetPrompt: 'Ваш хід — оберіть навичку.',
      stunnedPrompt: 'Вас оглушено — доступний лише Пропуск.',
      otherTurnPrompt: 'Хід гравця {name}...',
      eliminatedPrompt: 'Ви вибули — режим спостереження.',
      winnerPrompt: '{name} перемагає!',
      selectTargetHint: 'Торкніться суперника, щоб обрати ціль',
      opponentsLabel: 'Суперники',
      playerEliminated: '{name} вибув з бою',
      battleLogShow: 'Показати журнал бою',
      battleLogHide: 'Сховати журнал бою',
    },
    battleLog: {
      title: 'Журнал бою',
      noActionsYet: 'Немає дій.',
      turnLabel: 'Хід',
      used: 'використав',
      row: '{target}: {message}',
      messages: {
        damage: '{value} шкоди{crit}',
        dodge: 'ухилився',
        heal: '+{value} зцілення',
        lifesteal: '+{value} вампіризм',
        bleed: '-{value} кровотеча',
        poison: '-{value} отрута',
        ignition: '-{value} шкода вогнем',
        regeneration: '+{value} регенерація',
        thorns: '-{value} шипи',
        leech: '+{value} вампірик',
        cleanse: 'Очищено негативні ефекти',
        reduce_cooldowns: 'Зменшено всі власні кулдауни на {value}',
        resist: 'відбив {status}',
        reflect: 'відбив дебафи',
        apply_status: 'накладено {status}{value}{duration}',
        modify_stat: '{sign}{value} {stat}{duration}',
      },
      crit: ' (крит)',
      durationTurns: ' на {turns} ходів',
      hpDetails: 'Зміна HP',
      before: 'До',
      after: 'Після',
    },
    ruleLabels: {
      [GAME_RULES.ZERO_COOLDOWN]: 'Немає перезаряджання на початку',
      [GAME_RULES.PASSIVE_SKILL_COUNT]: 'Кількість пасивних навичок',
    },
    util: {
      self: 'собі',
      opponent: 'супернику',
    },
  },
  help: {
    title: 'Мета гри',
    goal: 'Опустити здоровʼя суперника до 0. Складіть набір навичок і використовуйте їх по черзі, поки один із бійців не впаде.',
    statsHeader: 'Стати',
    statsIntro: 'Стати — це числові характеристики бійця в бою.',
    stats: {
      hp: 'Поточне здоровʼя. Бій закінчується, коли воно сягає 0.',
      attack: 'Додається до базової шкоди навички.',
      armor: 'Зменшує вхідну шкоду.',
      dodge: 'Шанс повністю ігнорувати дію суперника.',
      crit: 'Шанс подвоїти загальну шкоду.',
    },
    skillsHeader: 'Навички',
    skillsIntro: `Перед боєм оберіть ${REQUIRED_ACTIVE_COUNT} активні навички, ${REQUIRED_HEALING_COUNT} лікувальну навичку та кількість пасивних навичок, задану правилом кімнати. Атака і Пропустити доступні завжди.`,
    activeSkills:
      'Активні навички використовуються у ваш хід і мають перезаряджання. Вони завдають шкоди, накладають ефекти, підсилюють вас або послаблюють суперника.',
    healingSkills:
      'Лікувальні навички відновлюють HP одразу і можуть накласти Регенерацію. Також мають перезаряджання.',
    passiveSkills:
      'Пасивні навички діють постійно. Вони змінюють ваші стати або дають постійні ефекти.',
    effectsHeader: 'Ефекти',
    effectsIntro:
      'Ефекти — це статуси на бійці. Одні тривають кілька ходів, інші залишаються на весь бій (пасивні).',
    turnHeader: 'Обробка ходу',
    turnIntro: 'Кожен хід проходить у фіксованому порядку:',
    turnSteps: [
      'Очищення (якщо є у навичці)',
      'Активне лікування',
      'Накладання ефектів на себе',
      'Накладання зміни статів на себе',
      'Перевірка на ухилення — якщо суперник ухилився, решта атаки пропускається',
      'Нанесення шкоди: мінімум 1, потім множник криту, множник Берсерка та зменшення опором',
      'Застосування шипів',
      'Застосування крадіжки здоровʼя / вампірика',
      'Якщо в захисника є Відбиття, вхідні дебафи (негативні статуси та зниження статів) перенаправляються на атакуючого',
      'Накладання ефектів на противника',
      'Накладання зміни статів на противника',
      'Перевірка смерті',
      'Обробити активні ефекти на собі (DoT / Регенерація) — пропустити Кровотечу, Отруту, Займання та Регенерацію, накладені в цей хід. Шкода від Займання збільшується на базове значення після кожного спрацювання до максимуму 20',
      'Перевірка смерті',
      'Скинути кулдаун навички, що оброблялася',
      'Зменшити кулдауни навичок (якщо не застанений)',
      'Застосувати наприкінці ходу ефекти зменшення кулдаунів на собі (наприклад, Медитація)',
      'Зменшити тривалість активних ефектів (пропустити Кровотечу, Отруту, Займання, Оніміння, Регенерацію та зниження статів, накладені в цей хід)',
      'Наступний хід',
    ],
  },
};

const translations: Record<
  LanguageCode,
  { game: ArenaTranslation; help: ArenaHelpTranslation }
> = {
  en,
  ua,
};

export function getArenaTranslations(lang: LanguageCode): {
  game: ArenaTranslation;
  help: ArenaHelpTranslation;
} {
  return translations[lang] ?? translations.en;
}
