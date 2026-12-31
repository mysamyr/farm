import { ERROR, LanguageCode, VALIDATION } from '@game/shared/constants';

import type { Language, Translation } from '../types/language.js';

function formatStatisticsDuration(
  ms: number,
  units: { hour: string; minute: string; second: string }
): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const parts: string[] = [];

  if (hours > 0) {
    parts.push(`${hours}${units.hour}`);
  }
  if (minutes > 0) {
    parts.push(`${minutes}${units.minute}`);
  }
  if (seconds > 0 || parts.length === 0) {
    parts.push(`${seconds}${units.second}`);
  }

  return parts.join(' ');
}

export { LanguageCode };

export const LANGUAGES_CONFIG: Language[] = [
  {
    name: 'English',
    code: LanguageCode.EN,
  },
  {
    name: 'Українська',
    code: LanguageCode.UA,
  },
];

/**
 * Core translations for the game-agnostic client shell.
 * Game-specific translations are managed by each game plugin.
 */
const translations: Record<LanguageCode, Translation> = {
  [LanguageCode.EN]: {
    errors: {
      [ERROR.NOT_AUTHENTICATED]: 'Please sign in to continue.',
      [ERROR.NO_USERNAME]: 'Please set your name first.',
      [ERROR.USERNAME_TAKEN]: 'This name is already taken.',
      [ERROR.NAME_TAKEN]: 'This name is already taken.',
      [ERROR.INVALID_PLAYER_NAME_LENGTH]: 'Invalid name length.',
      [ERROR.PLAYER_NOT_FOUND]: 'Player not found.',
      [ERROR.ALREADY_IN_ROOM]: 'You are already in a room.',
      [ERROR.ROOM_NOT_FOUND]: 'Room not found.',
      [ERROR.GAME_NOT_FOUND]: 'Game not found.',
      [ERROR.GAME_UNAVAILABLE]: 'This game is currently unavailable.',
      [ERROR.ROOM_FULL]: 'Room is full.',
      [ERROR.ROOM_NAME_TAKEN]:
        'A room with this name already exists. Please try again.',
      [ERROR.INVALID_ROOM_NAME]: 'Enter room name.',
      [ERROR.INVALID_ROOM_PASSWORD]: `Password must be ${VALIDATION.ROOM_PASSWORD.MIN_LENGTH}–${VALIDATION.ROOM_PASSWORD.MAX_LENGTH} characters.`,
      [ERROR.WRONG_ROOM_PASSWORD]: 'Wrong password.',
      [ERROR.NOT_OWNER]: 'You are not the room owner.',
      [ERROR.CANNOT_START]: 'Cannot start the game.',
      [ERROR.CANNOT_KICK]: 'Cannot kick this player.',
      [ERROR.PLAYER_KICKED]: 'You have been kicked from this room.',
      [ERROR.GAME_IN_PROGRESS]: 'Cannot join. Game is in progress.',
      [ERROR.GAME_NOT_RUNNING]: 'Game is not running.',
      [ERROR.NOT_YOUR_TURN]: 'It is not your turn.',
      [ERROR.EXCHANGE_IS_FORBIDDEN]: 'Exchange is not allowed.',
      [ERROR.NOT_ENOUGH_CARDS]: 'Not enough cards for this exchange.',
      [ERROR.LIMITED_CARDS_EXCEEDED]: 'Card limit exceeded.',
      [ERROR.UNKNOWN_EMOTE]: 'Unknown emote.',
      [ERROR.THROTTLED]: 'Too many requests. Please try again later.',
      [ERROR.TRADE_NOT_ALLOWED]: 'Player trade is not allowed.',
      [ERROR.TRADE_ALREADY_ACTIVE]: 'A trade is already in progress.',
      [ERROR.TRADE_NOT_ACTIVE]: 'No active trade.',
      [ERROR.TRADE_NOT_LOCKED]: 'Both players must lock their offers first.',
      [ERROR.INVALID_TRADE_TARGET]: 'Invalid trade target.',
      [ERROR.CHAT_READ_ONLY]: 'Spectators cannot send messages.',
      [ERROR.INVALID_CHAT_MESSAGE]: `Message must be 1–${VALIDATION.CHAT_MESSAGE.MAX_LENGTH} characters.`,
      // Client-only validations
      userNameTooShort: `Name must be at least ${VALIDATION.USER_NAME.MIN_LENGTH} characters.`,
      userNameTooLong: `Name must be at most ${VALIDATION.USER_NAME.MAX_LENGTH} characters.`,
      roomNameTooShort: `Room name must be at least ${VALIDATION.ROOM_NAME.MIN_LENGTH} characters.`,
      roomNameTooLong: `Room name must be at most ${VALIDATION.ROOM_NAME.MAX_LENGTH} characters.`,
      roomPasswordTooShort: `Password must be at least ${VALIDATION.ROOM_PASSWORD.MIN_LENGTH} characters.`,
      roomPasswordTooLong: `Password must be at most ${VALIDATION.ROOM_PASSWORD.MAX_LENGTH} characters.`,
      cannotJoin: 'Cannot join.',
      cannotJoinKicked: 'You have been kicked from this room.',
      apiErrorOnCreatingRoom: 'Error creating room: ',
      usernameSaveFailed: 'Could not save your name. Please try again.',
      signOutFailed: 'Could not sign out. Please try again.',
      savePreferencesFailed:
        'Could not save your preference. Please try again.',
    },
    catalog: {
      registrationRequired: 'You need to be registered to play this game.',
      roomsCount: (count: number): string =>
        count === 1 ? '1 room' : `${count} rooms`,
      playersRange: (min: number, max: number): string =>
        min === max ? `${min} players` : `${min}–${max} players`,
      empty: 'No games available right now.',
      singlePlayerSection: 'Single player',
      multiplayerSection: 'Multiplayer',
      favoritesSection: 'Favorites',
      addFavorite: (gameName: string): string => `Add ${gameName} to favorites`,
      removeFavorite: (gameName: string): string =>
        `Remove ${gameName} from favorites`,
      favoritesLoadFailed: 'Could not load favorites. Retrying shortly.',
      favoritesSaveFailed: 'Could not save your favorite. Please try again.',
      showMore: (count: number): string => `Show ${count} more`,
      showLess: 'Show less',
    },
    singlePlayer: {
      leaveRoom:
        'Leave your multiplayer room to start this single-player game?',
      leaveAndPlay: 'Leave room and play',
      leaveFailed:
        'Could not leave the room. Check your connection and try again.',
      statisticsFailed: 'Could not save this game result.',
    },
    siteRules: {
      title: 'Game Hub Rules',
      intro:
        'Welcome to Game Hub — a place to play together in real time. Please follow these guidelines so everyone has a fair and fun session.',
      sections: [
        {
          heading: 'Your name',
          body: 'Multiplayer games require an account with a unique name. Keep it respectful. You can change it anytime from the menu.',
        },
        {
          heading: 'How to play',
          body: 'Open a game from the catalog, then create a room or join an open one. The room owner starts the match when enough players are ready.',
        },
        {
          heading: 'Fair play',
          body: 'Do not harass other players, spam rooms, or disrupt games. Room owners may kick players who break these rules.',
        },
        {
          heading: 'Need help?',
          body: 'Each game has its own rules. Open a game and tap the help button to see how that game is played.',
        },
      ],
    },
    changeName: {
      title: 'Your name',
      description:
        'Please enter a display name. It is required to create rooms and play games with others. You can change it anytime in Profile.',
      placeholder: 'Enter your name',
      save: 'Save',
      saved: 'Your name has been saved.',
    },
    header: {
      signIn: 'Sign in',
      signUp: 'Sign up',
      profile: 'Profile',
      signOut: 'Sign out',
      leaveRoomConfirmation: 'Are you sure you want to leave the room?',
      changeLanguage: 'Change language',
      toggleTheme: 'Toggle theme',
      showRules: 'Show rules',
      openMenu: 'Open menu',
      language: 'Language',
      darkMode: 'Dark mode',
      lightMode: 'Light mode',
      rules: 'Rules',
      online: (count: number): string => `${count} Online`,
      spectators: (count: number): string => `Spectators: ${count}`,
    },
    statistics: {
      title: 'Statistics',
      navigationLabel: 'Statistics',
      selectGame: 'Select game',
      recentMatches: 'Recent matches',
      noMatches: 'No matches recorded yet.',
      pages: 'Match history pages',
      previousPage: 'Previous',
      nextPage: 'Next',
      win: 'Win',
      loss: 'Loss',
      autoWin: 'Auto win',
      players: (count: number): string =>
        count === 1 ? '1 player' : `${count} players`,
      duration: (ms: number): string =>
        formatStatisticsDuration(ms, {
          hour: 'h',
          minute: 'm',
          second: 's',
        }),
      reset: 'Reset Statistics',
      resetConfirmTitle: 'Reset all statistics?',
      resetConfirmMessage:
        'This will permanently remove match history for every game from your account.',
      resetConfirm: 'Clear All',
      lastMatch: 'Last played match',
    },
    dashboard: {
      backToGames: 'Back',
      createRoomBtn: 'Create Room',
      createProtectedRoomBtn: 'Create Protected Room',
      createRoomOptions: 'Room type',
      protectedRoom: 'Password protected',
      openRoomsHeader: 'Rooms',
      noActiveRooms: 'No rooms.',
      createRoom: 'Create a room to start.',
      roomRules: 'Rules',
      roomName: 'Room name',
      players: 'Players',
    },
    protectedRoom: {
      createTitle: 'Protected room',
      createDescription:
        'Only players who know the password can join. The password cannot be changed later.',
      nameLabel: 'Room name',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter password',
      create: 'Create',
      joinTitle: 'Enter password',
      joinDescription: (roomName: string): string =>
        `Room "${roomName}" is password protected.`,
      join: 'Join',
    },
    roomButton: {
      full: 'Full',
      join: 'Join',
      watch: 'Watch',
      joined: 'Joined',
      enter: 'Enter',
      startGame: 'Start Game',
      closeRoom: 'Close Room',
      leaveRoom: 'Leave Room',
      kick: 'Kick',
    },
    kick: {
      confirmTitle: 'Kick player',
      confirmMessage: (name: string): string =>
        `Are you sure you want to kick ${name}? They will not be able to rejoin this room.`,
      confirmButton: 'Kick',
    },
    roomState: {
      idle: 'Idle',
      running: 'Running',
      finished: 'Finished',
    },
    you: 'You',
    owner: 'by',
    youWin: 'You win!',
    cancel: 'Cancel',
    close: 'Close',
    postGame: {
      title: 'Game over',
      winner: (name: string): string => `Winner: ${name}`,
      rematch: 'Rematch',
      lobby: 'To lobby',
      decline: 'Decline',
      leave: 'Leave room',
      minimize: 'Minimize',
      expand: 'Expand',
      ready: 'Ready',
      waiting: 'Waiting',
      seconds: (count: number): string => `${count}s`,
    },
    notifications: {
      playerJoined: (name: string): string => `${name} joined the room.`,
      playerLeft: (name: string): string => `${name} left the room.`,
      playerKicked: (name: string): string => `${name} has been kicked.`,
      youWereKicked: 'You have been kicked from the room.',
      roomClosed: (name: string): string => `${name} closed the room.`,
      gameFinished: (name: string): string => `Game over! Winner: ${name}`,
      tradeCancelled: (name: string): string => `${name} cancelled the trade.`,
      returnedToLobby: (name: string): string =>
        `${name} ended the game and returned everyone to the lobby.`,
    },
    chat: {
      title: 'Room chat',
      open: (unread: number): string =>
        unread > 0 ? `Open chat, ${unread} unread` : 'Open chat',
      placeholder: 'Type a message…',
      send: 'Send',
      empty: 'No messages yet.',
      readOnly: 'Spectators can only read the chat.',
    },
    inGame: {
      lobby: 'Return to lobby',
      lobbyConfirmTitle: 'Return to lobby?',
      lobbyConfirmMessage:
        'This will immediately end the current game for all players and move everyone back to the lobby. No winner will be recorded.',
      lobbyConfirmButton: 'Return to lobby',
      voteTitle: 'Rematch vote',
      readyTitle: 'Get ready',
    },
  },
  [LanguageCode.UA]: {
    errors: {
      [ERROR.NOT_AUTHENTICATED]: 'Увійдіть, щоб продовжити.',
      [ERROR.NO_USERNAME]: 'Спочатку вкажіть ваше імʼя.',
      [ERROR.USERNAME_TAKEN]: 'Це імʼя вже зайняте.',
      [ERROR.NAME_TAKEN]: "Це ім'я вже зайняте.",
      [ERROR.INVALID_PLAYER_NAME_LENGTH]: 'Невірна довжина імені.',
      [ERROR.PLAYER_NOT_FOUND]: 'Гравця не знайдено.',
      [ERROR.ALREADY_IN_ROOM]: 'Ви вже в кімнаті.',
      [ERROR.ROOM_NOT_FOUND]: 'Кімнату не знайдено.',
      [ERROR.GAME_NOT_FOUND]: 'Гру не знайдено.',
      [ERROR.GAME_UNAVAILABLE]: 'Ця гра зараз недоступна.',
      [ERROR.ROOM_FULL]: 'Кімната переповнена.',
      [ERROR.ROOM_NAME_TAKEN]:
        'Кімната з такою назвою вже існує. Спробуйте ще раз.',
      [ERROR.INVALID_ROOM_NAME]: 'Введіть назву кімнати.',
      [ERROR.INVALID_ROOM_PASSWORD]: `Пароль має містити ${VALIDATION.ROOM_PASSWORD.MIN_LENGTH}–${VALIDATION.ROOM_PASSWORD.MAX_LENGTH} символів.`,
      [ERROR.WRONG_ROOM_PASSWORD]: 'Невірний пароль.',
      [ERROR.NOT_OWNER]: 'Ви не власник кімнати.',
      [ERROR.CANNOT_START]: 'Неможливо розпочати.',
      [ERROR.CANNOT_KICK]: 'Неможливо вигнати цього гравця.',
      [ERROR.PLAYER_KICKED]: 'Вас вигнали з цієї кімнати.',
      [ERROR.GAME_IN_PROGRESS]: 'Неможливо приєднатися. Гра в процесі.',
      [ERROR.GAME_NOT_RUNNING]: 'Гра не запущена.',
      [ERROR.NOT_YOUR_TURN]: 'Це не ваша черга.',
      [ERROR.EXCHANGE_IS_FORBIDDEN]: 'Обмін не дозволений.',
      [ERROR.NOT_ENOUGH_CARDS]: 'Недостатньо карт для цього обміну.',
      [ERROR.LIMITED_CARDS_EXCEEDED]: 'Ліміт карт перевищений.',
      [ERROR.UNKNOWN_EMOTE]: 'Невідомий емодзі.',
      [ERROR.THROTTLED]: 'Занадто багато запитів. Спробуйте пізніше.',
      [ERROR.TRADE_NOT_ALLOWED]: 'Обмін між гравцями не дозволений.',
      [ERROR.TRADE_ALREADY_ACTIVE]: 'Обмін вже в процесі.',
      [ERROR.TRADE_NOT_ACTIVE]: 'Немає активного обміну.',
      [ERROR.TRADE_NOT_LOCKED]: 'Обидва гравці повинні зафіксувати пропозицію.',
      [ERROR.INVALID_TRADE_TARGET]: 'Невірний гравець для обміну.',
      [ERROR.CHAT_READ_ONLY]: 'Глядачі не можуть надсилати повідомлення.',
      [ERROR.INVALID_CHAT_MESSAGE]: `Повідомлення має містити 1–${VALIDATION.CHAT_MESSAGE.MAX_LENGTH} символів.`,
      // Client-only validations
      userNameTooShort: `Імʼя має містити щонайменше ${VALIDATION.USER_NAME.MIN_LENGTH} символи.`,
      userNameTooLong: `Імʼя має містити щонайбільше ${VALIDATION.USER_NAME.MAX_LENGTH} символів.`,
      roomNameTooShort: `Назва кімнати має містити щонайменше ${VALIDATION.ROOM_NAME.MIN_LENGTH} символи.`,
      roomNameTooLong: `Назва кімнати має містити щонайбільше ${VALIDATION.ROOM_NAME.MAX_LENGTH} символів.`,
      roomPasswordTooShort: `Пароль має містити щонайменше ${VALIDATION.ROOM_PASSWORD.MIN_LENGTH} символи.`,
      roomPasswordTooLong: `Пароль має містити щонайбільше ${VALIDATION.ROOM_PASSWORD.MAX_LENGTH} символів.`,
      cannotJoin: 'Неможливо приєднатися.',
      cannotJoinKicked: 'Вас вигнали з цієї кімнати.',
      apiErrorOnCreatingRoom: 'Помилка при створенні кімнати: ',
      usernameSaveFailed: 'Не вдалося зберегти імʼя. Спробуйте ще раз.',
      signOutFailed: 'Не вдалося вийти. Спробуйте ще раз.',
      savePreferencesFailed:
        'Не вдалося зберегти налаштування. Спробуйте ще раз.',
    },
    catalog: {
      singlePlayerSection: 'Одиночні ігри',
      multiplayerSection: 'Багатокористувацькі ігри',
      favoritesSection: 'Улюблені',
      addFavorite: (gameName: string): string =>
        `Додати ${gameName} до улюблених`,
      removeFavorite: (gameName: string): string =>
        `Видалити ${gameName} з улюблених`,
      favoritesLoadFailed:
        'Не вдалося завантажити улюблені ігри. Незабаром спробуємо ще раз.',
      favoritesSaveFailed:
        'Не вдалося зберегти улюблену гру. Спробуйте ще раз.',
      showMore: (count: number): string => `Показати ще ${count}`,
      showLess: 'Згорнути',
      registrationRequired: 'Щоб грати в цю гру, потрібно зареєструватися.',
      roomsCount: (count: number): string => {
        const n = count % 10;
        const n100 = count % 100;
        if (n === 1 && n100 !== 11) return `${count} кімната`;
        if (n >= 2 && n <= 4 && (n100 < 12 || n100 > 14)) {
          return `${count} кімнати`;
        }
        return `${count} кімнат`;
      },
      playersRange: (min: number, max: number): string =>
        min === max ? `👥 ${min}` : `👥 ${min}–${max}`,
      empty: 'Наразі немає доступних ігор.',
    },
    singlePlayer: {
      leaveRoom:
        'Залишити багатокористувацьку кімнату, щоб почати одиночну гру?',
      leaveAndPlay: 'Залишити кімнату та грати',
      leaveFailed:
        'Не вдалося залишити кімнату. Перевірте з’єднання та спробуйте ще раз.',
      statisticsFailed: 'Не вдалося зберегти результат гри.',
    },
    siteRules: {
      title: 'Правила Game Hub',
      intro:
        'Ласкаво просимо до Game Hub — місця для спільної гри в реальному часі. Дотримуйтесь цих правил, щоб усім було комфортно.',
      sections: [
        {
          heading: 'Ваше імʼя',
          body: 'Для багатокористувацьких ігор потрібен акаунт з унікальним імʼям. Будьте ввічливі. Змінити його можна будь-коли в меню.',
        },
        {
          heading: 'Як грати',
          body: 'Оберіть гру в каталозі, потім створіть кімнату або приєднайтесь до відкритої. Власник кімнати запускає гру, коли набереться достатньо гравців.',
        },
        {
          heading: 'Чесна гра',
          body: 'Не ображайте інших гравців, не спамте кімнати і не зривайте ігри. Власник кімнати може вигнати гравця, який порушує правила.',
        },
        {
          heading: 'Потрібна допомога?',
          body: 'У кожної гри свої правила. Відкрийте гру і натисніть кнопку допомоги, щоб дізнатися, як у неї грати.',
        },
      ],
    },
    changeName: {
      title: 'Ваше імʼя',
      description:
        'Будь ласка, введіть відображуване імʼя. Воно потрібне, щоб створювати кімнати та грати з іншими. Змінити його можна будь-коли в профілі.',
      placeholder: 'Введіть ваше імʼя',
      save: 'Зберегти',
      saved: 'Ваше імʼя збережено.',
    },
    header: {
      signIn: 'Увійти',
      signUp: 'Зареєструватися',
      profile: 'Профіль',
      signOut: 'Вийти',
      leaveRoomConfirmation: 'Ви впевнені, що хочете залишити кімнату?',
      changeLanguage: 'Змінити мову',
      toggleTheme: 'Змінити тему',
      showRules: 'Показати правила',
      openMenu: 'Відкрити меню',
      language: 'Мова',
      darkMode: 'Темна тема',
      lightMode: 'Світла тема',
      rules: 'Правила',
      online: (count: number): string => `${count} онлайн`,
      spectators: (count: number): string => `Глядачі: ${count}`,
    },
    statistics: {
      title: 'Статистика',
      navigationLabel: 'Статистика',
      selectGame: 'Оберіть гру',
      recentMatches: 'Останні матчі',
      noMatches: 'Зіграних матчів ще немає.',
      pages: 'Сторінки історії матчів',
      previousPage: 'Назад',
      nextPage: 'Далі',
      win: 'Перемога',
      loss: 'Поразка',
      autoWin: 'Авто-виграш',
      players: (count: number): string => {
        const n = count % 10;
        const n100 = count % 100;
        if (n === 1 && n100 !== 11) return `${count} гравець`;
        if (n >= 2 && n <= 4 && (n100 < 12 || n100 > 14)) {
          return `${count} гравці`;
        }
        return `${count} гравців`;
      },
      duration: (ms: number): string =>
        formatStatisticsDuration(ms, {
          hour: ' год',
          minute: ' хв',
          second: ' с',
        }),
      reset: 'Скинути статистику',
      resetConfirmTitle: 'Скинути всю статистику?',
      resetConfirmMessage:
        'Це назавжди видалить історію матчів усіх ігор з вашого облікового запису.',
      resetConfirm: 'Очистити все',
      lastMatch: 'Останній зіграний матч',
    },
    dashboard: {
      backToGames: 'Назад',
      createRoomBtn: 'Створити кімнату',
      createProtectedRoomBtn: 'Створити захищену кімнату',
      createRoomOptions: 'Тип кімнати',
      protectedRoom: 'Захищено паролем',
      openRoomsHeader: 'Кімнати',
      noActiveRooms: 'Немає кімнат.',
      createRoom: 'Створіть кімнату щоб розпочати.',
      roomRules: 'Правила',
      roomName: 'Назва кімнати',
      players: 'Гравців',
    },
    protectedRoom: {
      createTitle: 'Захищена кімната',
      createDescription:
        'Приєднатися зможуть лише гравці, які знають пароль. Пароль не можна буде змінити.',
      nameLabel: 'Назва кімнати',
      passwordLabel: 'Пароль',
      passwordPlaceholder: 'Введіть пароль',
      create: 'Створити',
      joinTitle: 'Введіть пароль',
      joinDescription: (roomName: string): string =>
        `Кімната «${roomName}» захищена паролем.`,
      join: 'Приєднатися',
    },
    roomButton: {
      full: 'Повна',
      join: 'Приєднатися',
      watch: 'Дивитися',
      joined: 'Приєднано',
      enter: 'Увійти',
      startGame: 'Розпочати Гру',
      closeRoom: 'Закрити Кімнату',
      leaveRoom: 'Залишити Кімнату',
      kick: 'Вигнати',
    },
    kick: {
      confirmTitle: 'Вигнати гравця',
      confirmMessage: (name: string): string =>
        `Ви впевнені, що хочете вигнати ${name}? Вони не зможуть повернутися до цієї кімнати.`,
      confirmButton: 'Вигнати',
    },
    roomState: {
      idle: 'В очікуванні',
      running: 'В процесі',
      finished: 'Завершена',
    },
    you: 'Ви',
    owner: 'Власник',
    youWin: 'Ви виграли!',
    cancel: 'Скасувати',
    close: 'Закрити',
    postGame: {
      title: 'Гра завершена',
      winner: (name: string): string => `Переможець: ${name}`,
      rematch: 'Реванш',
      lobby: 'У лобі',
      decline: 'Відхилити',
      leave: 'Покинути кімнату',
      minimize: 'Згорнути',
      expand: 'Розгорнути',
      ready: 'Готовий',
      waiting: 'Очікує',
      seconds: (count: number): string => `${count}с`,
    },
    notifications: {
      playerJoined: (name: string): string => `${name} приєднався до кімнати.`,
      playerLeft: (name: string): string => `${name} покинув кімнату.`,
      playerKicked: (name: string): string => `${name} був вигнаний.`,
      youWereKicked: 'Вас вигнали з кімнати.',
      roomClosed: (name: string): string => `${name} закрив кімнату.`,
      gameFinished: (name: string): string =>
        `Гра закінчена! Переможець: ${name}`,
      tradeCancelled: (name: string): string => `${name} скасував обмін.`,
      returnedToLobby: (name: string): string =>
        `${name} завершив гру і повернув усіх у лобі.`,
    },
    chat: {
      title: 'Чат кімнати',
      open: (unread: number): string =>
        unread > 0 ? `Відкрити чат, непрочитаних: ${unread}` : 'Відкрити чат',
      placeholder: 'Напишіть повідомлення…',
      send: 'Надіслати',
      empty: 'Повідомлень ще немає.',
      readOnly: 'Глядачі можуть лише читати чат.',
    },
    inGame: {
      lobby: 'Повернутись у лобі',
      lobbyConfirmTitle: 'Повернутись у лобі?',
      lobbyConfirmMessage:
        'Це негайно завершить поточну гру для всіх гравців і поверне всіх у лобі. Переможець зараховано не буде.',
      lobbyConfirmButton: 'Повернутись у лобі',
      voteTitle: 'Голосування за реванш',
      readyTitle: 'Приготуйтесь',
    },
  },
};

export default translations;
