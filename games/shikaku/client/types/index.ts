export interface CellPosition {
  row: number;
  col: number;
}

export interface Cell extends CellPosition {
  clue: number | null;
  blocked: boolean;
}

export interface Level {
  id: string;
  name: string;
  width: number;
  height: number;
  cells: Cell[];
}

export interface Rectangle {
  top: number;
  left: number;
  bottom: number;
  right: number;
}

export interface Progress {
  completed: Set<string>;
  unlocked: Set<string>;
}

export interface GameState {
  levels: Level[];
  trackProgress: boolean;
  progress: Progress;
  currentLevelId: string | null;
  rectangles: Rectangle[];
  status: 'idle' | 'playing' | 'won';
}
