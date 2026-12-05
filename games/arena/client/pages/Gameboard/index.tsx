import { type ReactElement } from 'react';

import { useRoom, useRoomRole } from '@game/client-core/hooks';
import { GamePlayRouter } from '@game/client-core/routing';

import { type Room } from '@game/game-arena/shared';

import { SkillDetailProvider } from '../../components/SkillDetailProvider.js';
import { isAllPlayersReady } from '../../utils/index.js';

import Fight from '../Fight/index.js';
import Preparation from '../Preparation/index.js';

import styles from './Gameboard.module.css';

function GameboardContent(): ReactElement {
  const { currentRoom: rawCurrentRoom } = useRoom();
  const { isSpectator } = useRoomRole();
  const currentRoom = rawCurrentRoom as unknown as Room | null;

  if (!currentRoom) {
    return <></>;
  }

  return (
    <div className={styles.container}>
      <GamePlayRouter
        activeRoute={isAllPlayersReady(currentRoom) ? 'fight' : 'prepare'}
        routes={{
          prepare: <Preparation room={currentRoom} isSpectator={isSpectator} />,
          fight: <Fight room={currentRoom} isSpectator={isSpectator} />,
        }}
      />
    </div>
  );
}

export default function Gameboard(): ReactElement {
  return (
    <SkillDetailProvider>
      <GameboardContent />
    </SkillDetailProvider>
  );
}
