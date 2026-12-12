import { LanguageCode } from '@game/client-core/constants';
import { useLanguage } from '@game/client-core/hooks';

const en = {
  name: 'Shikaku',
  description:
    'Divide the board into rectangles, or create your own logic puzzles.',
  help: 'How to play',
  rules: [
    'Each number is the area of its rectangle (4 cells can form a 2 by 2 rectangle).',
    'Every rectangle must contain exactly one number.',
    'Drag from a clue to draw its rectangle. Cover every playable cell; dark cells are unavailable.',
    'Overlap a placed rectangle to remove it, or click a cell in a block to unselect it. Releasing outside the board commits the last valid rectangle.',
  ],
  complete: 'Level complete!',
  levels: 'Levels',
  replay: 'Replay',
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
  createLevel: 'Create custom level',
  editLevel: 'Edit custom level',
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
  editorHint:
    'Click a cell and type a number (type consecutive digits for larger clues). Q makes a cell unavailable (dark). Backspace or Delete clears it to a playable cell without a clue. Arrow keys move between cells. Every playable cell must be covered by rectangles, each containing one clue equal to its area. Reset restores the board as it was when opened. Keyboard required; mobile editing is not supported yet.',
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
};

const ua: typeof en = {
  name: 'Shikaku',
  description:
    'Поділіть поле на прямокутники або створюйте власні головоломки.',
  help: 'Як грати',
  rules: [
    'Кожне число позначає площу прямокутника (4 клітинки можуть утворити прямокутник 2 на 2).',
    'Кожен прямокутник має містити рівно одне число.',
    'Тягніть від числа, щоб намалювати прямокутник. Покрийте всі доступні клітинки; темні клітинки недоступні.',
    'Перекрийте прямокутник або натисніть на його клітинку, щоб прибрати його. Відпускання за межами поля зберігає останній допустимий прямокутник.',
  ],
  complete: 'Рівень пройдено!',
  levels: 'Рівні',
  replay: 'Зіграти ще раз',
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
  createLevel: 'Створити власний рівень',
  editLevel: 'Редагувати власний рівень',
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
  editorHint:
    'Натисніть клітинку та введіть число (кілька цифр поспіль для більших чисел). Q робить клітинку недоступною (темною). Backspace або Delete очищує її. Стрілки переміщують між клітинками. Покрийте всі доступні клітинки прямокутниками, кожен з яких містить одне число, що дорівнює його площі. Скидання відновлює початкове поле. Потрібна клавіатура; редагування на мобільних пристроях поки не підтримується.',
  customBoard: 'Поле власного рівня',
  board: 'Поле Шикаку',
  cell: (row, col, blocked, clue) =>
    `Рядок ${row}, стовпець ${col}, ${blocked ? 'недоступна' : clue === null ? 'без числа' : `число ${clue}`}`,
  enterSize: max => `Введіть ціле число від 1 до ${max}.`,
  enterClue: max => `Введіть число від 1 до ${max}. Backspace очищує клітинку.`,
  checking: 'Перевірка розв’язку... Можна скасувати будь-коли.',
  noSolution:
    'Це поле не має розв’язку. Змініть числа або недоступні клітинки перед збереженням.',
  solverError: 'Не вдалося перевірити поле. Спробуйте зберегти ще раз.',
  validation: {
    name: 'Введіть назву рівня.',
    separator: 'Назва рівня не може містити |.',
    duplicate: 'Власний рівень із такою назвою вже існує.',
    size: 'Ширина та висота мають бути цілими числами від 1 до 20.',
    clues: 'Числа мають бути цілими, додатними та не перевищувати площу поля.',
  },
};

export const getShikakuTranslation = (language: LanguageCode) =>
  language === LanguageCode.UA ? ua : en;

export function useShikakuTranslation() {
  const { language } = useLanguage();
  return getShikakuTranslation(language);
}
