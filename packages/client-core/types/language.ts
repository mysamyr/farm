import type { ERROR } from '@game/shared/constants';

import type { LanguageCode } from '../constants/index.js';

export type Language = {
  name: string;
  code: LanguageCode;
};

type ClientErrorKeys = {
  cannotJoin: string;
  cannotJoinKicked: string;
  userNameTooShort: string;
  userNameTooLong: string;
  roomNameTooShort: string;
  roomNameTooLong: string;
  roomPasswordTooShort: string;
  roomPasswordTooLong: string;
  apiErrorOnCreatingRoom: string;
  usernameSaveFailed: string;
  signOutFailed: string;
  savePreferencesFailed: string;
};

type ErrorMessages = ClientErrorKeys & Record<ERROR, string>;

/**
 * Core translation type for the game-agnostic client shell.
 * Game-specific translations are managed by each game plugin independently.
 */
export type Translation = {
  errors: ErrorMessages;
  catalog: {
    roomsCount: (count: number) => string;
    playersRange: (min: number, max: number) => string;
    empty: string;
    registrationRequired: string;
    singlePlayerSection: string;
    multiplayerSection: string;
    favoritesSection: string;
    addFavorite: (gameName: string) => string;
    removeFavorite: (gameName: string) => string;
    favoritesLoadFailed: string;
    favoritesSaveFailed: string;
    showMore: (count: number) => string;
    showLess: string;
  };
  singlePlayer: {
    leaveRoom: string;
    leaveAndPlay: string;
    leaveFailed: string;
    statisticsFailed: string;
  };
  siteRules: {
    title: string;
    intro: string;
    sections: Array<{ heading: string; body: string }>;
  };
  changeName: {
    title: string;
    description: string;
    placeholder: string;
    save: string;
    saved: string;
  };
  header: {
    signIn: string;
    signUp: string;
    profile: string;
    signOut: string;
    leaveRoomConfirmation: string;
    changeLanguage: string;
    toggleTheme: string;
    showRules: string;
    openMenu: string;
    language: string;
    darkMode: string;
    lightMode: string;
    rules: string;
    online: (count: number) => string;
    spectators: (count: number) => string;
  };
  statistics: {
    title: string;
    navigationLabel: string;
    selectGame: string;
    recentMatches: string;
    noMatches: string;
    pages: string;
    previousPage: string;
    nextPage: string;
    win: string;
    loss: string;
    autoWin: string;
    players: (count: number) => string;
    duration: (ms: number) => string;
    reset: string;
    resetConfirmTitle: string;
    resetConfirmMessage: string;
    resetConfirm: string;
    lastMatch: string;
  };
  dashboard: {
    backToGames: string;
    createRoomBtn: string;
    createProtectedRoomBtn: string;
    createRoomOptions: string;
    protectedRoom: string;
    openRoomsHeader: string;
    noActiveRooms: string;
    createRoom: string;
    roomRules: string;
    roomName: string;
    players: string;
  };
  protectedRoom: {
    createTitle: string;
    createDescription: string;
    nameLabel: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    create: string;
    joinTitle: string;
    joinDescription: (roomName: string) => string;
    join: string;
  };
  roomButton: {
    full: string;
    join: string;
    watch: string;
    joined: string;
    enter: string;
    startGame: string;
    closeRoom: string;
    leaveRoom: string;
    kick: string;
  };
  kick: {
    confirmTitle: string;
    confirmMessage: (playerName: string) => string;
    confirmButton: string;
  };
  you: string;
  owner: string;
  youWin: string;
  cancel: string;
  close: string;
  postGame: {
    title: string;
    winner: (winnerName: string) => string;
    rematch: string;
    lobby: string;
    decline: string;
    leave: string;
    minimize: string;
    expand: string;
    ready: string;
    waiting: string;
    seconds: (count: number) => string;
  };
  roomState: {
    idle: string;
    running: string;
    finished: string;
  };
  notifications: {
    playerJoined: (playerName: string) => string;
    playerLeft: (playerName: string) => string;
    playerKicked: (playerName: string) => string;
    youWereKicked: string;
    roomClosed: (playerName: string) => string;
    gameFinished: (winnerName: string) => string;
    tradeCancelled: (playerName: string) => string;
    returnedToLobby: (playerName: string) => string;
  };
  chat: {
    title: string;
    open: (unread: number) => string;
    placeholder: string;
    send: string;
    empty: string;
    readOnly: string;
  };
  inGame: {
    lobby: string;
    lobbyConfirmTitle: string;
    lobbyConfirmMessage: string;
    lobbyConfirmButton: string;
    voteTitle: string;
    readyTitle: string;
  };
};
