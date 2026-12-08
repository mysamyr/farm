import { GameId } from '@game/shared/constants';
import type { GameHandlerContext } from '@game/shared/engine';
import type {
  BasePlayer,
  BaseRoom,
  BaseRules,
  GameActionPayload,
  GameMetadata,
  MultiplayerGameMetadata,
  SocketAck,
  RoomRole,
} from '@game/shared/types';
import { isMultiplayerGame, isSinglePlayerGame } from '@game/shared/utils';

import type { Router } from 'express';

import type { AppServer } from '../types/index.js';

export interface CatalogGameRegistration {
  metadata: GameMetadata;
  router?: Router;
}

/**
 * Server-side game module interface.
 * Extends the shared GameModule with server-specific lifecycle hooks.
 */
export interface ServerGameModule<
  TRoom extends BaseRoom = BaseRoom,
  TPlayer extends BasePlayer = BasePlayer,
> {
  /** Unique game identifier */
  readonly gameId: GameId;

  /** Game configuration */
  readonly config: {
    minPlayers: number;
    maxPlayers: number;
  };

  /** Game display metadata for client */
  readonly metadata: MultiplayerGameMetadata;

  /** Additional validation before game can start */
  canStartGame?: (room: TRoom) => boolean;

  /** Initialize room-specific fields when creating a room */
  addRoomFields: () => Pick<TRoom, 'rules'> & Partial<TRoom>;

  /** Validate an incoming partial room-rule update */
  validateRules?: (rules: BaseRules) => boolean;

  /** Return the room state visible to one room member. */
  projectRoomState?: (room: TRoom, viewerId: string, role: RoomRole) => TRoom;

  /** Handle player removal from room. May return the winner when the removal ends the match. */
  onPlayerRemoved?: (room: TRoom, playerId: string) => TPlayer | void;

  /** Handle player reconnection with new socket ID */
  onPlayerReconnected?: (
    room: TRoom,
    oldPlayerId: string,
    newPlayerId: string
  ) => void;

  /** Handle player win condition */
  onPlayerWin?: (io: AppServer, room: TRoom, player: TPlayer) => void;

  /** Initialize game state when game starts */
  onGameStart?: (io: AppServer, room: TRoom) => void;

  /** Handle a game action payload */
  handleAction?: (
    ctx: GameHandlerContext,
    payload: GameActionPayload,
    ack?: (response: SocketAck) => void
  ) => void;
}

/**
 * Registry for managing game modules.
 * Provides centralized access to game-specific logic.
 */
class GameRegistry {
  private modules = new Map<GameId, ServerGameModule>();
  private catalog = new Map<GameId, CatalogGameRegistration>();

  registerSinglePlayer(
    registration: CatalogGameRegistration & {
      metadata: Extract<GameMetadata, { mode: 'single-player' }>;
    }
  ): void {
    if (!isSinglePlayerGame(registration.metadata)) {
      throw new Error(
        'Single-player registration requires single-player metadata'
      );
    }
    this.registerCatalogEntry(registration);
  }

  private registerCatalogEntry(registration: CatalogGameRegistration): void {
    const { id } = registration.metadata;
    if (!Object.values(GameId).includes(id) || this.catalog.has(id)) {
      throw new Error(`Invalid or duplicate game registration: "${id}"`);
    }
    this.catalog.set(id, registration);
  }

  getCatalogEntries(): CatalogGameRegistration[] {
    return Array.from(this.catalog.values());
  }

  /**
   * Register a game module.
   */
  register<TRoom extends BaseRoom, TPlayer extends BasePlayer>(
    module: ServerGameModule<TRoom, TPlayer>,
    router?: Router
  ): void {
    if (
      !isMultiplayerGame(module.metadata) ||
      module.metadata.id !== module.gameId ||
      module.config.minPlayers !== module.metadata.minPlayers ||
      module.config.maxPlayers !== module.metadata.maxPlayers
    ) {
      throw new Error(`Invalid multiplayer registration: "${module.gameId}"`);
    }
    this.registerCatalogEntry({ metadata: module.metadata, router });
    this.modules.set(module.gameId, module as unknown as ServerGameModule);
  }

  /**
   * Get a registered game module.
   * @throws Error if game is not registered
   */
  get(gameId: GameId): ServerGameModule {
    const module = this.modules.get(gameId);
    if (!module) {
      throw new Error(`Game "${gameId}" is not registered`);
    }
    return module;
  }

  /**
   * Check if a game is registered.
   */
  has(gameId: GameId): boolean {
    return this.modules.has(gameId);
  }

  /**
   * Get all registered game IDs.
   */
  getRegisteredGames(): GameId[] {
    return Array.from(this.modules.keys());
  }

  /**
   * Get all registered game modules.
   */
  getAll(): ServerGameModule[] {
    return Array.from(this.modules.values());
  }

  /**
   * Get game configuration.
   */
  getConfig(gameId: GameId): ServerGameModule['config'] {
    return this.get(gameId).config;
  }

  /**
   * Get all game metadata for client consumption.
   */
  getAllMetadata(): GameMetadata[] {
    return this.getCatalogEntries().map(entry => entry.metadata);
  }
}

export const gameRegistry = new GameRegistry();
