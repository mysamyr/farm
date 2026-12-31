import { type ReactElement, useCallback, useId, useState } from 'react';

import { Button, Slider } from '@game/client-core/components';
import { ButtonVariant } from '@game/client-core/constants';
import { useLanguage, useRoom, useSnackbar } from '@game/client-core/hooks';
import { emitEvent, getSocketId } from '@game/client-core/socket';
import type { RuleConfig } from '@game/client-core/types';
import { classNames, resolveErrorMessage } from '@game/client-core/utils';
import { ERROR, EVENTS, ROOM_STATES, VALIDATION } from '@game/shared/constants';
import type { BasePlayer, BaseRoom, SocketAck } from '@game/shared/types';
import { isMultiplayerGame } from '@game/shared/utils';
import { useNavigate } from 'react-router-dom';

import { Tag } from '../../../components/index.js';
import { getGameBoardPath } from '../../../constants/index.js';
import {
  useActiveGame,
  useGameConfig,
  useGames,
  useKickPlayer,
} from '../../../hooks/index.js';
import { graphemeLength, isValidRoomName } from '../../../utils/index.js';

import styles from './ActiveRoom.module.css';

export default function ActiveRoom(): ReactElement | null {
  const { currentRoom } = useRoom();
  const { translation } = useLanguage();
  const { showSnackbar } = useSnackbar();
  const { getGame } = useGames();
  const { config: gameConfig } = useGameConfig(currentRoom?.game ?? null);

  const onAck = useCallback(
    (res: SocketAck): void => {
      if (!res.ok) {
        showSnackbar(resolveErrorMessage(res.error, translation));
      }
    },
    [showSnackbar, translation]
  );

  if (!currentRoom) {
    return null;
  }

  const gameMetadata = getGame(currentRoom.game);
  const minPlayers = isMultiplayerGame(gameMetadata)
    ? gameMetadata.minPlayers
    : 1;
  const maxPlayers = isMultiplayerGame(gameMetadata)
    ? gameMetadata.maxPlayers
    : 1;
  const isOwner = currentRoom.ownerId === getSocketId();
  const playerCount = currentRoom.players.length;
  const canStartGame =
    playerCount >= minPlayers &&
    playerCount <= maxPlayers &&
    currentRoom.state === ROOM_STATES.IDLE &&
    !currentRoom.vote;
  const canEnterGame = currentRoom.state === ROOM_STATES.RUNNING;
  const rules = isMultiplayerGame(gameConfig) ? gameConfig.rules : [];
  const enabledRules = rules.filter(
    rule => rule.type === 'number' || currentRoom.rules[rule.key]
  );

  return (
    <aside className={styles.activeRoom}>
      <header className={styles.header}>
        {isOwner ? (
          <RoomNameInput room={currentRoom} onAck={onAck} />
        ) : (
          <h3 className={styles.roomName}>{currentRoom.name}</h3>
        )}
        <span className={styles.playerCount}>
          {playerCount}/{maxPlayers} {translation.dashboard.players}
        </span>
      </header>

      <PlayersList
        room={currentRoom}
        isOwner={isOwner}
        youLabel={translation.you}
        kickLabel={translation.roomButton.kick}
      />

      <RulesSection
        room={currentRoom}
        isOwner={isOwner}
        rules={rules}
        enabledRules={enabledRules}
        onAck={onAck}
      />

      <RoomActions
        room={currentRoom}
        isOwner={isOwner}
        canStartGame={canStartGame}
        canEnterGame={canEnterGame}
        onAck={onAck}
      />
    </aside>
  );
}

function RoomNameInput({
  room,
  onAck,
}: {
  room: BaseRoom;
  onAck: (res: SocketAck) => void;
}): ReactElement {
  const { translation } = useLanguage();
  const errorId = useId();
  const [roomName, setRoomName] = useState(room.name);
  const [showError, setShowError] = useState(false);
  const isInvalid = !isValidRoomName(roomName);
  const error = showError && isInvalid ? translation.errors.roomNameTooShort : null;

  return (
    <>
      <input
        type="text"
        className={classNames(
          styles.roomName,
          isInvalid && styles.roomNameInvalid
        )}
        aria-label={translation.dashboard.roomName}
        aria-invalid={isInvalid}
        aria-describedby={error ? errorId : undefined}
        value={roomName}
        maxLength={VALIDATION.ROOM_NAME.MAX_LENGTH}
        onChange={event => {
          const nextValue = event.target.value;
          if (graphemeLength(nextValue) > VALIDATION.ROOM_NAME.MAX_LENGTH) {
            return;
          }
          setRoomName(nextValue);
        }}
        onBlur={() => {
          const nextName = roomName.trim();
          setShowError(!isValidRoomName(nextName));
          if (!isValidRoomName(nextName) || nextName === room.name) {
            return;
          }

          emitEvent(
            EVENTS.ROOM_UPDATE,
            { roomId: room.id, name: nextName },
            onAck
          );
        }}
      />
      {/* Announced to assistive technology; the invalid border is the visual cue. */}
      <span id={errorId} role="alert" className={styles.visuallyHidden}>
        {error}
      </span>
    </>
  );
}

function PlayersList({
  room,
  isOwner,
  youLabel,
  kickLabel,
}: {
  room: BaseRoom;
  isOwner: boolean;
  youLabel: string;
  kickLabel: string;
}): ReactElement {
  const kickPlayer = useKickPlayer();
  const socketId = getSocketId();

  return (
    <div className={styles.playersList}>
      {room.players.map(player => (
        <PlayerRow
          key={player.id}
          player={player}
          isSelf={player.id === socketId}
          canKick={
            isOwner && player.id !== socketId && player.id !== room.ownerId
          }
          youLabel={youLabel}
          kickLabel={kickLabel}
          onKick={() => {
            kickPlayer(room.id, player);
          }}
        />
      ))}
    </div>
  );
}

function PlayerRow({
  player,
  isSelf,
  canKick,
  youLabel,
  kickLabel,
  onKick,
}: {
  player: BasePlayer;
  isSelf: boolean;
  canKick: boolean;
  youLabel: string;
  kickLabel: string;
  onKick: () => void;
}): ReactElement {
  return (
    <div
      className={classNames(styles.playerItem, isSelf && styles.currentUser)}
    >
      <span className={styles.playerIdentity}>
        {player.name}
        {isSelf ? ` (${youLabel})` : ''}
      </span>
      <span className={styles.playerActions}>
        {canKick ? (
          <Button
            variant={ButtonVariant.DANGER}
            className={styles.kickButton}
            onClick={onKick}
          >
            {kickLabel}
          </Button>
        ) : null}
      </span>
    </div>
  );
}

function RulesSection({
  room,
  isOwner,
  rules,
  enabledRules,
  onAck,
}: {
  room: BaseRoom;
  isOwner: boolean;
  rules: RuleConfig[];
  enabledRules: RuleConfig[];
  onAck: (res: SocketAck) => void;
}): ReactElement | null {
  const { language, translation } = useLanguage();
  const visibleRules = isOwner ? rules : enabledRules;

  if (visibleRules.length === 0) {
    return null;
  }

  const onRuleChange = (key: string, value: boolean | number): void => {
    emitEvent(
      EVENTS.ROOM_UPDATE,
      { roomId: room.id, rules: { [key]: value } },
      onAck
    );
  };

  return (
    <div className={styles.rulesSection}>
      <h4>{translation.dashboard.roomRules}</h4>
      {isOwner ? (
        <div className={styles.rulesToggles}>
          {rules.map(rule =>
            rule.type === 'number' ? (
              <label key={rule.key} className={styles.ruleSetting}>
                <span>{rule.label(language)}</span>
                <select
                  className={styles.ruleNumber}
                  value={String(room.rules[rule.key])}
                  onChange={event => {
                    onRuleChange(rule.key, Number(event.currentTarget.value));
                  }}
                >
                  {Array.from(
                    {
                      length: Math.floor((rule.max - rule.min) / rule.step) + 1,
                    },
                    (_, index) => rule.min + index * rule.step
                  ).map(value => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <Slider
                key={rule.key}
                label={rule.label(language)}
                checked={!!room.rules[rule.key]}
                onChange={event => {
                  onRuleChange(rule.key, event.currentTarget.checked);
                }}
              />
            )
          )}
        </div>
      ) : (
        <ul className={styles.rulesTags}>
          {enabledRules.map(rule => {
            const label =
              typeof room.rules[rule.key] === 'number'
                ? `${rule.label(language)}: ${room.rules[rule.key]}`
                : rule.label(language);
            return (
              <li key={rule.key}>
                <Tag title={label}>{label}</Tag>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function RoomActions({
  room,
  isOwner,
  canStartGame,
  canEnterGame,
  onAck,
}: {
  room: BaseRoom;
  isOwner: boolean;
  canStartGame: boolean;
  canEnterGame: boolean;
  onAck: (res: SocketAck) => void;
}): ReactElement {
  const navigate = useNavigate();
  const { cleanupCurrentIdleRoom } = useActiveGame();
  const { translation } = useLanguage();
  const { showSnackbar } = useSnackbar();

  const onStartGame = useCallback(() => {
    if (!canStartGame) {
      showSnackbar(translation.errors[ERROR.CANNOT_START]);
      return;
    }

    emitEvent(EVENTS.GAME_START, { roomId: room.id }, onAck);
  }, [canStartGame, onAck, room.id, showSnackbar, translation]);

  return (
    <div className={styles.actions}>
      {canEnterGame ? (
        <Button
          variant={ButtonVariant.SUCCESS}
          onClick={() => {
            void navigate(getGameBoardPath(room.game));
          }}
        >
          {translation.roomButton.enter}
        </Button>
      ) : null}
      {isOwner && !canEnterGame ? (
        <Button
          variant={ButtonVariant.SUCCESS}
          disabled={!canStartGame}
          onClick={onStartGame}
        >
          {translation.roomButton.startGame}
        </Button>
      ) : null}
      <Button variant={ButtonVariant.DANGER} onClick={cleanupCurrentIdleRoom}>
        {isOwner
          ? translation.roomButton.closeRoom
          : translation.roomButton.leaveRoom}
      </Button>
    </div>
  );
}
