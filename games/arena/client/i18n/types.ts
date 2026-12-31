import type {
  ApplyStatusAction,
  DirectActionValue,
  LogEffectKind,
  SkillId,
  StatId,
  EffectId,
  GAME_RULES,
} from '../../shared/index.js';

export type ArenaStatLabelsTranslation = Record<StatId, string>;

type ValuedEffectId = Extract<
  ApplyStatusAction,
  { value: DirectActionValue }
>['status'];
type EffectValueTemplate = `${string}{value}${string}`;

export type ArenaEffectsTranslation = {
  [Id in EffectId]: {
    name: string;
    description: string;
  } & (Id extends ValuedEffectId
    ? {
        value: {
          badge: EffectValueTemplate;
          description: EffectValueTemplate;
        };
      }
    : { value?: never });
};

export type ArenaSkillNamesTranslation = Record<SkillId, string>;

export interface ArenaSkillEffectLabelsTranslation {
  damage: string;
  heal: string;
  lifesteal: string;
  applyStatus: string;
  modifyStat: string;
  cleanse: string;
  reduceCooldowns: string;
  durationTurns: string;
  durationPassive: string;
  cooldown: string;
  noEffects: string;
  valueCurrentHp: string;
  valueMaxHp: string;
  valueStat: string;
  valueDamageDealt: string;
}

export interface ArenaPreparationTranslation {
  activeSkillsLabel: string;
  healingSkillsLabel: string;
  passiveSkillsLabel: string;
  activeSkillsFull: string;
  healingSkillFull: string;
  passiveSkillsFull: string;
  waitingForOpponent: string;
  waitingForPlayers: string;
  failedToReady: string;
  readyButton: string;
  resetButton: string;
  spectatorTitle: string;
  spectatorDescription: string;
  readyStatus: string;
  selectingStatus: string;
  victoryTitle: string;
  victoryMessage: string;
  opponentLeftTitle: string;
  opponentLeftMessage: string;
}

export interface ArenaFightTranslation {
  yourSkillsLabel: string;
  opponentTurnBadge: string;
  gameOverBadge: string;
  failedToUseSkill: string;
  turnBadge: string;
  winnerBadge: string;
  targetBadge: string;
  eliminatedBadge: string;
  yourTurnPrompt: string;
  yourTurnNoTargetPrompt: string;
  stunnedPrompt: string;
  otherTurnPrompt: string;
  eliminatedPrompt: string;
  winnerPrompt: string;
  selectTargetHint: string;
  opponentsLabel: string;
  playerEliminated: string;
  battleLogShow: string;
  battleLogHide: string;
}

export interface ArenaBattleLogTranslation {
  title: string;
  noActionsYet: string;
  turnLabel: string;
  used: string;
  row: `${string}{target}${string}{message}${string}`;
  messages: Record<LogEffectKind, string>;
  crit: string;
  durationTurns: string;
  hpDetails: string;
  before: string;
  after: string;
}

export type ArenaRuleLabelsTranslation = Record<GAME_RULES, string>;

export interface UtilTranslation {
  self: string;
  opponent: string;
}

export interface ArenaTranslation {
  name: string;
  shortDescription: string;
  statLabels: ArenaStatLabelsTranslation;
  effects: ArenaEffectsTranslation;
  skillNames: ArenaSkillNamesTranslation;
  skillEffectLabels: ArenaSkillEffectLabelsTranslation;
  skillInfoLabel: string;
  preparation: ArenaPreparationTranslation;
  fight: ArenaFightTranslation;
  battleLog: ArenaBattleLogTranslation;
  ruleLabels: ArenaRuleLabelsTranslation;
  util: UtilTranslation;
}

export type ArenaHelpStatDescriptions = Record<StatId, string>;

export interface ArenaHelpTranslation {
  title: string;
  goal: string;
  statsHeader: string;
  statsIntro: string;
  stats: ArenaHelpStatDescriptions;
  skillsHeader: string;
  skillsIntro: string;
  activeSkills: string;
  healingSkills: string;
  passiveSkills: string;
  effectsHeader: string;
  effectsIntro: string;
  turnHeader: string;
  turnIntro: string;
  turnSteps: string[];
}
