import type { LanguageCode } from '@game/client-core/constants';

import { GAME_RULES } from '../../shared/index.js';

import type { FarmHelpTranslation, FarmTranslation } from './types.js';

export type * from './types.js';

const en = {
  game: {
    name: 'Super Farm',
    shortDescription:
      'Collect animals, dodge predators, and be the first to complete your farm.',
    exchangeAnimalsHeader: 'Exchange Animals',
    winner: 'WINNER',
    yourTurn: 'YOUR TURN',
    gameButton: { throwDice: 'Throw Dice' },
    trade: {
      buttonLabel: 'Trade',
      modalTitle: 'Trade with',
      youGive: 'You give',
      youReceive: 'You receive',
      lock: 'Lock Offer',
      confirm: 'Confirm',
      cancel: 'Cancel',
      waitingForOpponent: 'Waiting for opponent to lock...',
      opponentLocked: 'Opponent locked their offer!',
      bothLocked: 'Locked — confirm to trade!',
    },
    ruleLabels: {
      [GAME_RULES.EXTRA_DUCK]: 'Extra duck on start',
      [GAME_RULES.ONE_EXCHANGE]: 'One exchange per turn',
      [GAME_RULES.UNLIMITED_CARDS]: 'Unlimited cards',
      [GAME_RULES.ALLOW_PLAYER_TRADE]: 'Allow player trade',
    },
  } satisfies FarmTranslation,
  help: {
    title: 'Game Goal',
    goal: 'Be the first to collect 1 animal of each species on your farm: Duck 🦆, Goat 🐐, Pig 🐖, Horse 🐎, Cow 🐄',
    componentsHeader: 'Components',
    components: [
      'Dice: 2 pcs',
      'Faces: 🦆, 🐐, 🐖, 🐎 / 🐄, 🦊 / 🐻.',
      'Main herd: 60 🦆, 24 🐐, 20 🐖, 12 🐎, 8 🐄.',
      'Dogs: 4 🐕 (protects from 🦊), 2 🐕‍🦺 (protects from 🐻)',
    ],
    turnHeader: "Player's Turn",
    turnParagraphs: [
      '(Optional) make 1 or several exchanges with the main herd (according to rules) before rolling.',
      'Throw 2 dice',
      'Apply results (predators / breeding)',
    ],
    breedingHeader: 'Breeding of animals',
    breedingParagraphs: [
      'Only animals shown on the dice breed.',
      'To breed you need a pair of the same species.',
      'You receive 1 new animal from the main herd for each full pair.',
    ],
    examplesHeader: 'Examples:',
    examples: [
      'Have 1 🦆, rolled 1 🦆 → (1+1)/2 = +1 🦆 (1 pair)',
      'Have 3 🦆, rolled 🦆🦆 → (3+2)/2 = +2 🦆 (2 pairs)',
      'No 🐖 nor 🐎, rolled 🐖 + 🐎 → nothing, because there were no pairs',
    ],
    predatorsHeader: 'Predators',
    predators: [
      '🦊 Fox → you return all 🦆 and 🐐 to the main herd',
      '🐻 Bear → you return all 🐖 and 🐎 to the main herd',
    ],
    protectionHeader: 'Protection from predators',
    protection: [
      '🐕 Small dog → protects from 🦊',
      '🐕‍🦺 Big dog → protects from 🐻',
      'On attack only dog is returned, animals are kept',
    ],
    rulesHeader: 'Rules',
    rules: [
      {
        ruleName: GAME_RULES.EXTRA_DUCK,
        description:
          'Each player begins with 1 🦆 (but 🦊 still eats ALL ducks).',
      },
      {
        ruleName: GAME_RULES.ONE_EXCHANGE,
        description: 'Only 1 exchange with the main herd before rolling.',
      },
      {
        ruleName: GAME_RULES.UNLIMITED_CARDS,
        description:
          'No limit to animal cards (you may have more than main herd counts).',
      },
      {
        ruleName: GAME_RULES.ALLOW_PLAYER_TRADE,
        description: 'Players can trade animals with each other.',
      },
    ],
  } satisfies FarmHelpTranslation,
};

const ua = {
  game: {
    name: 'Весела Ферма',
    shortDescription:
      'Розводь тварин, уникай хижаків і першим заповни свою ферму.',
    exchangeAnimalsHeader: 'Обмін Тваринами',
    winner: 'ПЕРЕМОЖЕЦЬ',
    yourTurn: 'ВАША ЧЕРГА',
    gameButton: { throwDice: 'Кинути Кубики' },
    trade: {
      buttonLabel: 'Обмін',
      modalTitle: 'Обмін з',
      youGive: 'Ви віддаєте',
      youReceive: 'Ви отримуєте',
      lock: 'Зафіксувати',
      confirm: 'Підтвердити',
      cancel: 'Скасувати',
      waitingForOpponent: 'Очікуємо фіксації суперника...',
      opponentLocked: 'Суперник зафіксував пропозицію!',
      bothLocked: 'Зафіксовано — підтвердіть обмін!',
    },
    ruleLabels: {
      [GAME_RULES.EXTRA_DUCK]: 'Додаткова качка на старті',
      [GAME_RULES.ONE_EXCHANGE]: 'Один обмін за хід',
      [GAME_RULES.UNLIMITED_CARDS]: 'Безкінечна кількість карт',
      [GAME_RULES.ALLOW_PLAYER_TRADE]: 'Обмін між гравцями',
    },
  } satisfies FarmTranslation,
  help: {
    title: 'Мета гри',
    goal: 'Першим зібрати на своїй фермі по 1 тварині кожного виду: Качка 🦆, Коза 🐐, Свиня 🐖, Кінь 🐎, Корова 🐄',
    componentsHeader: 'Компоненти',
    components: [
      'Кубики: 2 шт',
      'Грані: 🦆, 🐐, 🐖, 🐎 / 🐄, 🦊 / 🐻.',
      'Головне стадо: 60 🦆, 24 🐐, 20 🐖, 12 🐎, 8 🐄.',
      'Собаки: 4 🐕(захист від 🦊), 2 🐕‍🦺(захист від 🐻)',
    ],
    turnHeader: 'Хід гравця',
    turnParagraphs: [
      '(Опціонально) зроби 1 чи кілька (згідно з правилами, описаними нижче) обмінів з головним стадом (за курсом)',
      'Кинь 2 кубики',
      'Застосуй результат (хижаки / розмноження)',
    ],
    breedingHeader: 'Розмноження тварин',
    breedingParagraphs: [
      'Розмножуються лише ті тварини, що випали на кубиках.',
      'Для розмноження потрібна пара одного виду.',
      'Отримуєш 1 нову тварину з головного стада за кожну повну пару.',
    ],
    examplesHeader: 'Приклади:',
    examples: [
      'Є 1 🦆, випала 1 🦆 → (1+1)/2 = +1 🦆 (1 пара)',
      'Є 3 🦆, випали 🦆🦆 → (3+2)/2 = +2 🦆 (2 пари)',
      'Немає ні 🐖 ні 🐎, випали 🐖 + 🐎 → нічого, бо цих тварин не було парами',
    ],
    predatorsHeader: 'Хижаки',
    predators: [
      '🦊 Лисиця → повертаєш у стадо всіх 🦆 і 🐐',
      '🐻 Ведмідь → повертаєш у стадо всіх 🐖 і 🐎',
    ],
    protectionHeader: 'Захист від хижаків',
    protection: [
      '🐕 Маленька собака → захищає від 🦊',
      '🐕‍🦺 Велика собака → захищає від 🐻',
      'При нападі віддається лише собака, тварини зберігаються',
    ],
    rulesHeader: 'Правила',
    rules: [
      {
        ruleName: GAME_RULES.EXTRA_DUCK,
        description:
          'Кожен гравець починає з 1 🦆 (але 🦊 так чи інакше зʼїдає всіх 🦆).',
      },
      {
        ruleName: GAME_RULES.ONE_EXCHANGE,
        description:
          'Перед кидком кубиків можливий лише 1 обмін з головним стадом.',
      },
      {
        ruleName: GAME_RULES.UNLIMITED_CARDS,
        description:
          'Ліміт карт тварин не застосовується (можна мати більше 60-ти 🦆, 24-ти 🐐...).',
      },
      {
        ruleName: GAME_RULES.ALLOW_PLAYER_TRADE,
        description: 'Гравці можуть обмінюватися тваринами між собою.',
      },
    ],
  } satisfies FarmHelpTranslation,
};

const translations: Record<
  LanguageCode,
  { game: FarmTranslation; help: FarmHelpTranslation }
> = {
  en,
  ua,
};

export function getFarmTranslations(lang: LanguageCode): {
  game: FarmTranslation;
  help: FarmHelpTranslation;
} {
  return translations[lang] ?? translations.en;
}
