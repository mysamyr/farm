import type { LanguageCode } from '@game/client-core/constants';

import type { ShikakuHelpTranslation, ShikakuTranslation } from './types.js';

export type * from './types.js';

const en: { game: ShikakuTranslation; help: ShikakuHelpTranslation } = {
  game: {
    name: 'Shikaku',
    shortDescription:
      'Divide the board into rectangles, or create your own logic puzzles.',
    levels: 'Levels',
    previous: 'Previous level',
    next: 'Next level',
    cancel: 'Cancel',
    delete: 'Delete',
    deleteTitle: 'Delete custom level',
    deleteMessage: (name: string) => `Delete "${name}"? This cannot be undone.`,
    reset: 'Reset progress',
    resetMessage: 'Reset all level progress? This cannot be undone.',
    resetDone: 'Progress reset.',
    resetError: 'Could not reset progress. Please try again.',
    loadError:
      'Could not load custom levels. Check browser storage and reload to try again.',
    saveError:
      'Could not save the level. Your draft is still here; check browser storage and try again.',
    deleteError: 'Could not delete the level. Please try again.',
    progressError:
      'Could not save level progress. Check browser storage and try again.',
    progressLoadError:
      'Could not load saved progress. Check browser storage; levels will start from the beginning.',
    invalidLevel: 'This level is unavailable or locked.',
    customLevels: 'Custom levels',
    createLevel: 'Create level',
    editLevel: 'Edit level',
    playLevel: (name: string) => `Play ${name}`,
    editNamedLevel: (name: string) => `Edit ${name}`,
    deleteNamedLevel: (name: string) => `Delete ${name}`,
    level: (name: string) => `Level ${name}`,
    back: 'Back',
    resetBoard: 'Reset board',
    levelName: 'Level name',
    width: 'Width',
    height: 'Height',
    save: 'Save',
    resetDraft: 'Reset',
    numericLegend: 'Enter a clue',
    backspaceLegend: 'Clear a cell',
    unavailableLegend: 'Mark unavailable',
    customBoard: 'Custom level board',
    board: 'Shikaku board',
    cell: (row: number, col: number, blocked: boolean, clue: number | null) =>
      `Row ${row}, column ${col}, ${blocked ? 'unavailable' : clue === null ? 'no clue' : `clue ${clue}`}`,
    enterSize: (max: number) => `Enter a whole number from 1 to ${max}.`,
    enterClue: (max: number) =>
      `Enter a clue from 1 to ${max}. Press Backspace to clear it.`,
    checking: 'Checking for a solution... You can cancel at any time.',
    noSolution:
      'This board has no solution. Adjust the clues or unavailable cells before saving.',
    solverError: 'Could not check the board. Please try saving again.',
    validation: {
      name: 'Enter a level name.',
      separator: 'Level names cannot contain |.',
      duplicate: 'A custom level with this name already exists.',
      size: 'Width and height must be whole numbers from 1 to 20.',
      clues:
        'Clues must be positive whole numbers no larger than the board area.',
    },
  },
  help: {
    title: 'How to play',
    goal: 'Divide every playable cell into rectangles. Each rectangle must contain exactly one clue and have an area equal to that clue.',
    cluesHeader: 'Clues',
    clueParagraphs: [
      'The number in a cell is the area of the rectangle containing it.',
      'For example, a clue of 4 may form a 1 by 4, 4 by 1, or 2 by 2 rectangle.',
    ],
    rectanglesHeader: 'Rectangles',
    rectangleParagraphs: [
      'Drag from a clue to draw a rectangle.',
      'The rectangle must include its clue and extend only across playable cells.',
      'Drag onto a placed rectangle to remove it, or click a cell in that rectangle to unselect it.',
      'Releasing outside the board keeps the last valid rectangle.',
    ],
    customHeader: 'Create custom levels',
    customParagraphs: [
      'Open the custom level editor and choose the board width and height.',
      'Place clues in cells and mark unavailable cells with Q.',
      'Use Backspace or Delete to clear a cell. Save the level only after it has a solution.',
    ],
    rulesHeader: 'Rules',
    rules: [
      'Every rectangle contains exactly one clue.',
      'The rectangle area equals its clue.',
      'Every playable cell belongs to a rectangle.',
    ],
  },
};

const ua: { game: ShikakuTranslation; help: ShikakuHelpTranslation } = {
  game: {
    name: 'Shikaku',
    shortDescription:
      'Поділіть поле на прямокутники або створюйте власні головоломки.',
    levels: 'Рівні',
    previous: 'Попередній рівень',
    next: 'Наступний рівень',
    cancel: 'Скасувати',
    delete: 'Видалити',
    deleteTitle: 'Видалити власний рівень',
    deleteMessage: name => `Видалити "${name}"? Цю дію неможливо скасувати.`,
    reset: 'Скинути прогрес',
    resetMessage: 'Скинути весь прогрес рівнів? Цю дію неможливо скасувати.',
    resetDone: 'Прогрес скинуто.',
    resetError: 'Не вдалося скинути прогрес. Спробуйте ще раз.',
    loadError:
      'Не вдалося завантажити власні рівні. Перевірте сховище браузера та перезавантажте сторінку.',
    saveError:
      'Не вдалося зберегти рівень. Чернетка залишається тут; перевірте сховище браузера та спробуйте ще раз.',
    deleteError: 'Не вдалося видалити рівень. Спробуйте ще раз.',
    progressError:
      'Не вдалося зберегти прогрес. Перевірте сховище браузера та спробуйте ще раз.',
    progressLoadError:
      'Не вдалося завантажити прогрес. Перевірте сховище браузера; рівні почнуться спочатку.',
    invalidLevel: 'Цей рівень недоступний або заблокований.',
    customLevels: 'Власні рівні',
    createLevel: 'Створити рівень',
    editLevel: 'Редагувати рівень',
    playLevel: name => `Грати: ${name}`,
    editNamedLevel: name => `Редагувати: ${name}`,
    deleteNamedLevel: name => `Видалити: ${name}`,
    level: name => `Рівень ${name}`,
    back: 'Назад',
    resetBoard: 'Очистити поле',
    levelName: 'Назва рівня',
    width: 'Ширина',
    height: 'Висота',
    save: 'Зберегти',
    resetDraft: 'Скинути',
    numericLegend: 'Ввести число-підказку',
    backspaceLegend: 'Очистити клітинку',
    unavailableLegend: 'Позначити недоступною',
    customBoard: 'Поле власного рівня',
    board: 'Поле Шикаку',
    cell: (row, col, blocked, clue) =>
      `Рядок ${row}, стовпець ${col}, ${blocked ? 'недоступна' : clue === null ? 'без числа' : `число ${clue}`}`,
    enterSize: max => `Введіть ціле число від 1 до ${max}.`,
    enterClue: max =>
      `Введіть число від 1 до ${max}. Backspace очищує клітинку.`,
    checking: 'Перевірка розв’язку... Можна скасувати будь-коли.',
    noSolution:
      'Це поле не має розв’язку. Змініть числа або недоступні клітинки перед збереженням.',
    solverError: 'Не вдалося перевірити поле. Спробуйте зберегти ще раз.',
    validation: {
      name: 'Введіть назву рівня.',
      separator: 'Назва рівня не може містити |.',
      duplicate: 'Власний рівень із такою назвою вже існує.',
      size: 'Ширина та висота мають бути цілими числами від 1 до 20.',
      clues:
        'Числа мають бути цілими, додатними та не перевищувати площу поля.',
    },
  },
  help: {
    title: 'Як грати',
    goal: 'Розділіть усі доступні клітинки на прямокутники. Кожен прямокутник має містити рівно одне число та мати площу, що дорівнює цьому числу.',
    cluesHeader: 'Числа',
    clueParagraphs: [
      'Число в клітинці позначає площу прямокутника, що містить цю клітинку.',
      'Наприклад, число 4 може утворити прямокутник 1 на 4, 4 на 1 або 2 на 2.',
    ],
    rectanglesHeader: 'Прямокутники',
    rectangleParagraphs: [
      'Тягніть від числа, щоб намалювати прямокутник.',
      'Прямокутник має містити це число і проходити лише через доступні клітинки.',
      'Потягніть на вже розміщений прямокутник, щоб прибрати його, або натисніть на клітинку всередині нього для скасування вибору.',
      'Відпускання за межами поля зберігає останній допустимий прямокутник.',
    ],
    customHeader: 'Створення власних рівнів',
    customParagraphs: [
      'Відкрийте редактор власних рівнів і оберіть ширину та висоту поля.',
      'Розмістіть числа в клітинках і позначте недоступні клітинки клавішею Q.',
      'Використовуйте Backspace або Delete для очищення клітинки. Зберігайте рівень лише після перевірки наявності розв’язку.',
    ],
    rulesHeader: 'Правила',
    rules: [
      'Кожен прямокутник містить рівно одне число.',
      'Площа прямокутника дорівнює його числу.',
      'Кожна доступна клітинка належить прямокутнику.',
    ],
  },
};

const translations: Record<
  LanguageCode,
  { game: ShikakuTranslation; help: ShikakuHelpTranslation }
> = {
  en,
  ua,
};

export function getShikakuTranslations(language: LanguageCode): {
  game: ShikakuTranslation;
  help: ShikakuHelpTranslation;
} {
  return translations[language] ?? translations.en;
}
