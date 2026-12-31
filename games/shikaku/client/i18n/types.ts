export interface ShikakuTranslation {
  name: string;
  shortDescription: string;
  levels: string;
  previous: string;
  next: string;
  cancel: string;
  delete: string;
  deleteTitle: string;
  deleteMessage: (name: string) => string;
  reset: string;
  resetMessage: string;
  resetDone: string;
  resetError: string;
  loadError: string;
  saveError: string;
  deleteError: string;
  progressError: string;
  progressLoadError: string;
  invalidLevel: string;
  customLevels: string;
  createLevel: string;
  editLevel: string;
  playLevel: (name: string) => string;
  editNamedLevel: (name: string) => string;
  deleteNamedLevel: (name: string) => string;
  level: (name: string) => string;
  back: string;
  resetBoard: string;
  levelName: string;
  width: string;
  height: string;
  save: string;
  resetDraft: string;
  numericLegend: string;
  backspaceLegend: string;
  unavailableLegend: string;
  customBoard: string;
  board: string;
  cell: (
    row: number,
    col: number,
    blocked: boolean,
    clue: number | null
  ) => string;
  enterSize: (max: number) => string;
  enterClue: (max: number) => string;
  checking: string;
  noSolution: string;
  solverError: string;
  validation: {
    name: string;
    separator: string;
    duplicate: string;
    size: string;
    clues: string;
  };
}

export interface ShikakuHelpTranslation {
  title: string;
  goal: string;
  cluesHeader: string;
  clueParagraphs: string[];
  rectanglesHeader: string;
  rectangleParagraphs: string[];
  customHeader: string;
  customParagraphs: string[];
  rulesHeader: string;
  rules: string[];
}
