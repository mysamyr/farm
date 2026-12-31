import {
  ERROR,
  EVENTS,
  type GameId,
  NOTIFICATION_TYPES,
  ROOM_STATES,
  VALIDATION,
} from '@game/shared/constants';

import type {
  BasePlayer,
  BaseRoom,
  RoomCreatePayload,
  RoomJoinPayload,
} from '@game/shared/types';
import type {
  RejoinRoomAck,
  RoomIdPayload,
  RoomKickPayload,
  RoomUpdatePayload,
  SpectateRoomAck,
} from '@game/shared/types';

import { isValidRoomPassword } from '@game/shared/utils';

import { LogLevel } from '../../constants/index.js';
import { isGameEnabled } from '../../games/availability.js';
import { gameRegistry } from '../../games/index.js';
import { projectRoomState } from '../../games/state.service.js';
import { log } from '../../services/logger.js';
import type { AckFunc, AppServer, AppSocket } from '../../types/index.js';
import { checkIfPlayerAlreadyInRoom } from '../player/player.helpers.js';

import {
  beginMidGameVote,
  beginPreGameVote,
  declineVote,
  returnRoomToLobby,
  voteRematch,
} from './rematch.service.js';
import { canStartGame } from './room.helpers.js';
import {
  createRoom,
  deleteRoom,
  getActiveRoom,
  getRoomById,
  getRoomRole,
  kickPlayerFromRoom,
  leaveRoom,
  listRooms,
  removePlayerFromRoom,
  removeSpectatorFromRoom,
  updateRoomsList,
} from './room.service.js';
import { getRoomPassword } from './room.store.js';

/**
 * Runs `handler` only while the resolved game is enabled. The handler starts after the
 * availability lookup, so it validates against the room state at that moment.
 */
function requireEnabledGame<TPayload>(
  resolveGame: (req: TPayload) => GameId | undefined,
  handler: (req: TPayload, ack?: AckFunc) => void
): (req: TPayload, ack?: AckFunc) => void {
  async function run(req: TPayload, ack?: AckFunc): Promise<void> {
    const gameId = resolveGame(req);
    if (gameId) {
      let enabled: boolean;
      try {
        enabled = await isGameEnabled(gameId);
      } catch (error) {
        log(LogLevel.ERROR, 'game:availability:error', {
          gameId,
          error: String(error),
        });
        enabled = false;
      }
      if (!enabled) {
        ack?.({ ok: false, error: ERROR.GAME_UNAVAILABLE });
        return;
      }
    }
    handler(req, ack);
  }
  return (req, ack) => {
    run(req, ack).catch((error: unknown) => {
      log(LogLevel.ERROR, 'room:handler:error', { error: String(error) });
    });
  };
}

const roomGame = (req: RoomIdPayload | undefined): GameId | undefined =>
  req ? getRoomById(req.roomId)?.game : undefined;

function createRoomPlayer(player: BasePlayer): BasePlayer {
  return {
    id: player.id,
    name: player.name,
  };
}

const createRoomHandler =
  (io: AppServer, socket: AppSocket) =>
  (req: RoomCreatePayload, ack?: AckFunc): void => {
    log(LogLevel.DEBUG, 'event:room:create', {
      socketId: socket.id,
      game: req.game,
    });

    if (!req.game || !gameRegistry.has(req.game)) {
      ack?.({ ok: false, error: ERROR.GAME_NOT_FOUND });
      return;
    }

    if (!socket.data.player.name) {
      ack?.({ ok: false, error: ERROR.NO_USERNAME });
      return;
    }

    if (getActiveRoom(socket.id)) {
      ack?.({ ok: false, error: ERROR.ALREADY_IN_ROOM });
      return;
    }

    const isProtected = req.password !== undefined;
    const name = isProtected ? String(req.name ?? '').trim() : req.name;

    if (isProtected) {
      const nameLength = [...name].length;
      if (
        nameLength < VALIDATION.ROOM_NAME.MIN_LENGTH ||
        nameLength > VALIDATION.ROOM_NAME.MAX_LENGTH
      ) {
        ack?.({ ok: false, error: ERROR.INVALID_ROOM_NAME });
        return;
      }
      if (!isValidRoomPassword(req.password)) {
        ack?.({ ok: false, error: ERROR.INVALID_ROOM_PASSWORD });
        return;
      }
    }

    if (listRooms().some(r => r.game === req.game && r.name === name)) {
      ack?.({ ok: false, error: ERROR.ROOM_NAME_TAKEN });
      return;
    }

    const room: BaseRoom = createRoom(socket.id, req.game, name, req.password);
    room.players.push(createRoomPlayer(socket.data.player));
    void socket.join(room.id);
    updateRoomsList(io);
    ack?.({ ok: true });
  };

const updateRoomHandler =
  (io: AppServer, socket: AppSocket) =>
  (req: RoomUpdatePayload, ack?: AckFunc): void => {
    log(LogLevel.DEBUG, 'event:room:update', {
      socketId: socket.id,
      ...req,
    });
    const room = getRoomById(req.roomId);
    if (!room) {
      ack?.({ ok: false, error: ERROR.ROOM_NOT_FOUND });
      return;
    }
    if (room.state !== ROOM_STATES.IDLE) {
      ack?.({ ok: false, error: ERROR.GAME_IN_PROGRESS });
      return;
    }
    if (socket.id !== room.ownerId) {
      ack?.({ ok: false, error: ERROR.NOT_OWNER });
      return;
    }

    if (req.name) {
      const nextName = req.name.trim();
      const nextNameLength = [...nextName].length;
      if (
        nextNameLength < VALIDATION.ROOM_NAME.MIN_LENGTH ||
        nextNameLength > VALIDATION.ROOM_NAME.MAX_LENGTH
      ) {
        ack?.({ ok: false, error: ERROR.INVALID_ROOM_NAME });
        return;
      }

      room.name = nextName;
    }
    if (req.rules) {
      const validateRules = gameRegistry.get(room.game).validateRules;
      if (validateRules && !validateRules(req.rules)) {
        ack?.({ ok: false });
        return;
      }
      room.rules = { ...room.rules, ...req.rules };
    }
    log(LogLevel.INFO, 'room:updated', {
      roomId: req.roomId,
      socketId: socket.id,
      name: req.name,
      rules: req.rules,
    });
    updateRoomsList(io);
    ack?.({ ok: true });
  };

const joinRoomHandler =
  (io: AppServer, socket: AppSocket) =>
  (req: RoomJoinPayload, ack?: AckFunc): void => {
    log(LogLevel.DEBUG, 'event:room:join', {
      socketId: socket.id,
      roomId: req.roomId,
    });

    const room = getRoomById(req.roomId);
    if (!room) {
      ack?.({ ok: false, error: ERROR.ROOM_NOT_FOUND });
      return;
    }
    if (room.state !== ROOM_STATES.IDLE) {
      ack?.({ ok: false, error: ERROR.GAME_IN_PROGRESS });
      return;
    }
    if (!socket.data.player.name) {
      ack?.({ ok: false, error: ERROR.NO_USERNAME });
      return;
    }
    if (getActiveRoom(socket.id)) {
      ack?.({ ok: false, error: ERROR.ALREADY_IN_ROOM });
      return;
    }
    if (room.blacklist.includes(socket.data.userId)) {
      ack?.({ ok: false, error: ERROR.PLAYER_KICKED });
      return;
    }
    if (room.isProtected && req.password !== getRoomPassword(room.id)) {
      ack?.({ ok: false, error: ERROR.WRONG_ROOM_PASSWORD });
      return;
    }
    const gameConfig = gameRegistry.getConfig(room.game);
    if (room.players.length >= gameConfig.maxPlayers) {
      ack?.({ ok: false, error: ERROR.ROOM_FULL });
      return;
    }
    if (checkIfPlayerAlreadyInRoom(room, socket)) {
      ack?.({ ok: false, error: ERROR.NAME_TAKEN });
      return;
    }

    room.players.push(createRoomPlayer(socket.data.player));
    void socket.join(room.id);

    io.to(room.id).emit(EVENTS.NOTIFICATION, {
      type: NOTIFICATION_TYPES.PLAYER_JOINED,
      data: socket.data.player.name,
    });

    updateRoomsList(io);
    ack?.({ ok: true });

    log(LogLevel.INFO, 'room:joined', {
      roomId: req.roomId,
      socketId: socket.id,
      playerName: socket.data.player.name,
    });
  };

const spectateRoomHandler =
  (io: AppServer, socket: AppSocket) =>
  (req: RoomIdPayload, ack?: AckFunc<SpectateRoomAck>): void => {
    const room = getRoomById(req.roomId);
    if (!room) {
      ack?.({ ok: false, error: ERROR.ROOM_NOT_FOUND });
      return;
    }
    if (room.state !== ROOM_STATES.RUNNING) {
      ack?.({ ok: false, error: ERROR.GAME_NOT_RUNNING });
      return;
    }
    if (!socket.data.player.name) {
      ack?.({ ok: false, error: ERROR.NO_USERNAME });
      return;
    }
    if (room.blacklist.includes(socket.data.userId)) {
      ack?.({ ok: false, error: ERROR.PLAYER_KICKED });
      return;
    }
    if (getActiveRoom(socket.id)) {
      ack?.({ ok: false, error: ERROR.ALREADY_IN_ROOM });
      return;
    }

    room.spectators.push(createRoomPlayer(socket.data.player));
    void socket.join(room.id);
    updateRoomsList(io);
    ack?.({ ok: true, room });

    log(LogLevel.INFO, 'room:spectated', {
      roomId: room.id,
      socketId: socket.id,
    });
  };

const leaveRoomHandler =
  (io: AppServer, socket: AppSocket) =>
  (req: RoomIdPayload, ack?: AckFunc): void => {
    log(LogLevel.DEBUG, 'event:room:leave', {
      socketId: socket.id,
      roomId: req.roomId,
    });

    const room = getRoomById(req.roomId);
    if (!room) {
      ack?.({ ok: false, error: ERROR.ROOM_NOT_FOUND });
      return;
    }

    const role = getRoomRole(room, socket.id);
    if (role === 'spectator') {
      removeSpectatorFromRoom(io, room, socket.id);
      ack?.({ ok: true });
      return;
    }
    if (role !== 'player') {
      ack?.({ ok: false, error: ERROR.PLAYER_NOT_FOUND });
      return;
    }

    removePlayerFromRoom(io, room, socket);

    io.to(room.id).emit(EVENTS.NOTIFICATION, {
      type: NOTIFICATION_TYPES.PLAYER_LEFT,
      data: socket.data.player.name,
    });

    ack?.({ ok: true });
  };

const kickRoomHandler =
  (io: AppServer, socket: AppSocket) =>
  (req: RoomKickPayload, ack?: AckFunc): void => {
    log(LogLevel.DEBUG, 'event:room:kick', {
      socketId: socket.id,
      roomId: req.roomId,
      playerId: req.playerId,
    });

    const room = getRoomById(req.roomId);
    if (!room) {
      ack?.({ ok: false, error: ERROR.ROOM_NOT_FOUND });
      return;
    }
    if (room.ownerId !== socket.id) {
      ack?.({ ok: false, error: ERROR.NOT_OWNER });
      return;
    }
    if (req.playerId === room.ownerId || req.playerId === socket.id) {
      ack?.({ ok: false, error: ERROR.CANNOT_KICK });
      return;
    }
    if (!room.players.some(p => p.id === req.playerId)) {
      ack?.({ ok: false, error: ERROR.PLAYER_NOT_FOUND });
      return;
    }

    const ok = kickPlayerFromRoom(io, room, req.playerId);
    if (!ok) {
      ack?.({ ok: false, error: ERROR.CANNOT_KICK });
      return;
    }

    ack?.({ ok: true });
  };

const closeRoomHandler =
  (io: AppServer, socket: AppSocket) =>
  (req: RoomIdPayload, ack?: AckFunc): void => {
    log(LogLevel.DEBUG, 'event:room:close', {
      socketId: socket.id,
      roomId: req.roomId,
    });

    const room = getRoomById(req.roomId);
    if (!room) {
      ack?.({ ok: false, error: ERROR.ROOM_NOT_FOUND });
      return;
    }
    if (room.ownerId !== socket.id) {
      ack?.({ ok: false, error: ERROR.NOT_OWNER });
      return;
    }
    if (room.state === ROOM_STATES.RUNNING) {
      ack?.({ ok: false, error: ERROR.GAME_IN_PROGRESS });
      return;
    }

    io.to(room.id).emit(EVENTS.NOTIFICATION, {
      type: NOTIFICATION_TYPES.CLOSE_ROOM,
      data: socket.data.player.name,
    });
    io.to(room.id).emit(EVENTS.ROOM_CLOSED);
    const sockets = io.sockets.adapter.rooms.get(room.id);
    if (sockets) {
      for (const sid of sockets) {
        leaveRoom(io, room.id, sid);
      }
    }
    deleteRoom(room.id);
    updateRoomsList(io);
    ack?.({ ok: true });

    log(LogLevel.INFO, 'room:closed', { roomId: req.roomId });
  };

const rejoinRoomHandler =
  (_io: AppServer, socket: AppSocket) =>
  (_req: null, ack?: AckFunc<RejoinRoomAck>): void => {
    log(LogLevel.DEBUG, 'event:room:rejoin', {
      socketId: socket.id,
    });

    const room = getActiveRoom(socket.id);
    if (!room) {
      ack?.({ ok: false, error: ERROR.ROOM_NOT_FOUND });
      return;
    }

    log(LogLevel.INFO, 'room:rejoined', {
      roomId: room.id,
      socketId: socket.id,
    });

    const role = getRoomRole(room, socket.id);
    if (ack && role) {
      ack({ ok: true, room: projectRoomState(room, socket.id, role) });
    }
  };

const startGameHandler =
  (io: AppServer, socket: AppSocket) =>
  (req: RoomIdPayload, ack?: AckFunc): void => {
    log(LogLevel.DEBUG, 'event:game:start', {
      socketId: socket.id,
      roomId: req.roomId,
    });

    const room = getRoomById(req.roomId);
    if (!room) {
      ack?.({ ok: false, error: ERROR.ROOM_NOT_FOUND });
      return;
    }
    if (room.ownerId !== socket.id) {
      ack?.({ ok: false, error: ERROR.NOT_OWNER });
      return;
    }
    if (!canStartGame(room)) {
      ack?.({ ok: false, error: ERROR.CANNOT_START });
      return;
    }

    const gameModule = gameRegistry.get(room.game);
    if (gameModule.canStartGame && !gameModule.canStartGame(room)) {
      ack?.({ ok: false, error: ERROR.CANNOT_START });
      return;
    }

    beginPreGameVote(io, room);
    ack?.({ ok: true });
  };

const rematchHandler =
  (io: AppServer, socket: AppSocket) =>
  (req: RoomIdPayload, ack?: AckFunc): void => {
    log(LogLevel.DEBUG, 'event:game:rematch', {
      socketId: socket.id,
      roomId: req.roomId,
    });

    const room = getRoomById(req.roomId);
    if (!room) {
      ack?.({ ok: false, error: ERROR.ROOM_NOT_FOUND });
      return;
    }
    if (
      (room.state === ROOM_STATES.FINISHED ||
        room.state === ROOM_STATES.IDLE) &&
      !room.vote
    ) {
      ack?.({ ok: false, error: ERROR.GAME_NOT_RUNNING });
      return;
    }
    if (!room.players.some(player => player.id === socket.id)) {
      ack?.({ ok: false, error: ERROR.PLAYER_NOT_FOUND });
      return;
    }

    if (room.state === ROOM_STATES.RUNNING && !room.vote) {
      beginMidGameVote(io, room);
    }

    const ok = voteRematch(io, room, socket.id);
    ack?.({ ok });
  };

const returnToLobbyHandler =
  (io: AppServer, socket: AppSocket) =>
  (req: RoomIdPayload, ack?: AckFunc): void => {
    log(LogLevel.DEBUG, 'event:game:return_to_lobby', {
      socketId: socket.id,
      roomId: req.roomId,
    });

    const room = getRoomById(req.roomId);
    if (!room) {
      ack?.({ ok: false, error: ERROR.ROOM_NOT_FOUND });
      return;
    }
    if (
      room.state !== ROOM_STATES.FINISHED &&
      room.state !== ROOM_STATES.RUNNING
    ) {
      ack?.({ ok: false, error: ERROR.GAME_NOT_RUNNING });
      return;
    }
    if (!room.players.some(player => player.id === socket.id)) {
      ack?.({ ok: false, error: ERROR.PLAYER_NOT_FOUND });
      return;
    }

    io.to(room.id).emit(EVENTS.NOTIFICATION, {
      type: NOTIFICATION_TYPES.RETURN_TO_LOBBY,
      data: socket.data.player.name,
    });
    returnRoomToLobby(io, room);
    ack?.({ ok: true });
  };

const rematchDeclineHandler =
  (io: AppServer, socket: AppSocket) =>
  (req: RoomIdPayload, ack?: AckFunc): void => {
    log(LogLevel.DEBUG, 'event:game:rematch_decline', {
      socketId: socket.id,
      roomId: req.roomId,
    });

    const room = getRoomById(req.roomId);
    if (!room) {
      ack?.({ ok: false, error: ERROR.ROOM_NOT_FOUND });
      return;
    }
    if (!room.players.some(player => player.id === socket.id)) {
      ack?.({ ok: false, error: ERROR.PLAYER_NOT_FOUND });
      return;
    }

    // Post-game decline → return everyone to lobby
    if (room.state === ROOM_STATES.FINISHED) {
      io.to(room.id).emit(EVENTS.NOTIFICATION, {
        type: NOTIFICATION_TYPES.RETURN_TO_LOBBY,
        data: socket.data.player.name,
      });
      returnRoomToLobby(io, room);
      ack?.({ ok: true });
      return;
    }

    // Pre-game or mid-game decline → clear the vote for everyone
    if (room.state === ROOM_STATES.RUNNING || room.state === ROOM_STATES.IDLE) {
      // Already in lobby with no active vote (e.g. another client/server already returned)
      if (room.state === ROOM_STATES.IDLE && !room.vote) {
        ack?.({ ok: true });
        return;
      }
      const ok = declineVote(io, room, socket.id);
      ack?.({ ok });
      return;
    }

    ack?.({ ok: false, error: ERROR.GAME_NOT_RUNNING });
  };

export function registerRoomFeature(io: AppServer, socket: AppSocket): void {
  socket.on(
    EVENTS.ROOM_CREATE,
    requireEnabledGame(
      req => (req?.game && gameRegistry.has(req.game) ? req.game : undefined),
      createRoomHandler(io, socket)
    )
  );
  socket.on(EVENTS.ROOM_UPDATE, updateRoomHandler(io, socket));
  socket.on(
    EVENTS.ROOM_JOIN,
    requireEnabledGame(roomGame, joinRoomHandler(io, socket))
  );
  socket.on(EVENTS.ROOM_SPECTATE, spectateRoomHandler(io, socket));
  socket.on(EVENTS.ROOM_LEAVE, leaveRoomHandler(io, socket));
  socket.on(EVENTS.ROOM_KICK, kickRoomHandler(io, socket));
  socket.on(EVENTS.ROOM_CLOSE, closeRoomHandler(io, socket));
  socket.on(EVENTS.ROOM_REJOIN, rejoinRoomHandler(io, socket));
  socket.on(
    EVENTS.GAME_START,
    requireEnabledGame(roomGame, startGameHandler(io, socket))
  );
  socket.on(
    EVENTS.GAME_REMATCH,
    requireEnabledGame(roomGame, rematchHandler(io, socket))
  );
  socket.on(EVENTS.GAME_REMATCH_DECLINE, rematchDeclineHandler(io, socket));
  socket.on(EVENTS.GAME_RETURN_TO_LOBBY, returnToLobbyHandler(io, socket));
}
