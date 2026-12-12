import type { ComponentType } from 'react';

import type { GameId, GameColor } from '@game/shared/constants';

import type { LanguageCode } from '../constants/index.js';

interface BaseRuleConfig {
  key: string;
  label: (language: LanguageCode) => string;
}

export interface BooleanRuleConfig extends BaseRuleConfig {
  type?: 'boolean';
}

export interface NumberRuleConfig extends BaseRuleConfig {
  type: 'number';
  min: number;
  max: number;
  step: number;
  default: number;
}

export type RuleConfig = BooleanRuleConfig | NumberRuleConfig;

interface BaseGameConfig {
  id: GameId;
  color: GameColor;
  emoji: string;
  bannerUrl: string;
  title: (language: LanguageCode) => string;
  shortDescription: (language: LanguageCode) => string;
  GameboardPage: ComponentType;
  HelpModal: ComponentType;
}

export interface MultiplayerGameConfig extends BaseGameConfig {
  mode: 'multiplayer';
  maxPlayers: number;
  minPlayers: number;
  rules: RuleConfig[];
  useGameSubscriptions: (args: { onCurrentUserWon: () => void }) => void;
}

export interface SinglePlayerGameConfig extends BaseGameConfig {
  mode: 'single-player';
}

export type GameConfig = MultiplayerGameConfig | SinglePlayerGameConfig;
