import {
  DIFFICULTIES,
  cloneGrid,
  generatePuzzle,
  isSolved,
  specForDifficulty,
  specForGrid,
  type Difficulty,
  type Grid,
  type Puzzle,
} from "./sudoku";

export const MAX_STRIKES = 3;
export const STARTING_HINTS = 3;
export const MAX_HINTS = 16;

export interface Move {
  index: number;
  prev: number;
  next: number;
}

export type GameStatus = "playing" | "won" | "lost";

export interface GameState {
  difficulty: Difficulty;
  puzzle: Grid;
  solution: Grid;
  board: Grid;
  selected: number | null;
  strikes: number;
  hintsRemaining: number;
  history: Move[];
  status: GameStatus;
  lastWrongIndex: number | null;
  elapsedMs: number;
  dailyDate: string | null;
  camp: number | null;
}

export function createGame(
  puzzle: Puzzle,
  hints = STARTING_HINTS,
  dailyDate: string | null = null,
  camp: number | null = null,
): GameState {
  return {
    difficulty: puzzle.difficulty,
    puzzle: cloneGrid(puzzle.puzzle),
    solution: cloneGrid(puzzle.solution),
    board: cloneGrid(puzzle.puzzle),
    selected: firstEmpty(puzzle.puzzle),
    strikes: 0,
    hintsRemaining: hints,
    history: [],
    status: "playing",
    lastWrongIndex: null,
    elapsedMs: 0,
    dailyDate,
    camp: dailyDate ? null : camp,
  };
}

export function startGame(difficulty: Difficulty, random?: () => number, hints = STARTING_HINTS): GameState {
  return createGame(generatePuzzle(difficulty, random), hints);
}

export function isGiven(state: GameState, index: number): boolean {
  return state.puzzle[index] !== 0;
}

export function firstEmpty(grid: Grid): number | null {
  const index = grid.findIndex((value) => value === 0);
  return index === -1 ? null : index;
}

export function selectCell(state: GameState, index: number): GameState {
  if (state.status !== "playing") return state;
  if (index < 0 || index >= state.board.length) return state;
  return { ...state, selected: index, lastWrongIndex: null };
}

export function canEdit(state: GameState, index: number): boolean {
  return state.status === "playing" && !isGiven(state, index);
}

export interface PlaceResult {
  state: GameState;
  strike: boolean;
  placed: boolean;
}

export function placeAnimal(state: GameState, animal: number): PlaceResult {
  if (state.status !== "playing" || state.selected === null) {
    return { state, strike: false, placed: false };
  }
  const index = state.selected;
  if (!canEdit(state, index)) {
    return { state, strike: false, placed: false };
  }
  if (animal < 1 || animal > specForGrid(state.board).maxValue) {
    return { state, strike: false, placed: false };
  }
  if (state.board[index] === animal) {
    return { state, strike: false, placed: false };
  }

  const board = cloneGrid(state.board);
  const prev = board[index];
  board[index] = animal;
  const history = state.history.concat({ index, prev, next: animal });
  const wrong = animal !== state.solution[index];
  const strikes = wrong ? state.strikes + 1 : state.strikes;
  let status: GameStatus = "playing";
  if (strikes >= MAX_STRIKES) status = "lost";
  else if (isSolved(board, state.solution)) status = "won";

  return {
    placed: true,
    strike: wrong,
    state: {
      ...state,
      board,
      history,
      strikes,
      status,
      lastWrongIndex: wrong ? index : null,
    },
  };
}

export function eraseCell(state: GameState): GameState {
  if (state.status !== "playing" || state.selected === null) return state;
  const index = state.selected;
  if (!canEdit(state, index) || state.board[index] === 0) return state;
  const board = cloneGrid(state.board);
  const prev = board[index];
  board[index] = 0;
  return {
    ...state,
    board,
    history: state.history.concat({ index, prev, next: 0 }),
    lastWrongIndex: null,
  };
}

export function undo(state: GameState): GameState {
  if (state.status === "won") return state;
  if (state.history.length === 0) return state;
  if (state.status === "lost") {
    // Allow reviewing the last moves after a loss only through Retry / New.
    return state;
  }
  const history = state.history.slice();
  const move = history.pop()!;
  const board = cloneGrid(state.board);
  board[move.index] = move.prev;
  return {
    ...state,
    board,
    history,
    selected: move.index,
    lastWrongIndex: null,
  };
}

export function retryPuzzle(state: GameState, hints = STARTING_HINTS): GameState {
  return createGame(
    {
      difficulty: state.difficulty,
      puzzle: state.puzzle,
      solution: state.solution,
    },
    hints,
    state.dailyDate,
    state.camp ?? null,
  );
}

function emptyCells(board: Grid): number[] {
  const cells: number[] = [];
  for (let index = 0; index < board.length; index++) {
    if (board[index] === 0) cells.push(index);
  }
  return cells;
}

function hintTarget(state: GameState, random: () => number): number | null {
  const empties = emptyCells(state.board);
  if (empties.length === 0) return null;
  const pick = Math.min(empties.length - 1, Math.floor(random() * empties.length));
  return empties[pick] ?? null;
}

export interface HintResult {
  state: GameState;
  used: boolean;
  index: number | null;
}

export function useHint(state: GameState, random: () => number = Math.random): HintResult {
  if (state.status !== "playing" || state.hintsRemaining <= 0) {
    return { state, used: false, index: null };
  }
  const index = hintTarget(state, random);
  if (index === null) {
    return { state, used: false, index: null };
  }
  const animal = state.solution[index];
  const board = cloneGrid(state.board);
  const prev = board[index];
  board[index] = animal;
  let status: GameStatus = "playing";
  if (isSolved(board, state.solution)) status = "won";
  return {
    used: true,
    index,
    state: {
      ...state,
      board,
      selected: index,
      hintsRemaining: state.hintsRemaining - 1,
      history: state.history.concat({ index, prev, next: animal }),
      status,
      lastWrongIndex: null,
    },
  };
}

export function animalCounts(board: Grid): number[] {
  const counts = Array(10).fill(0);
  for (const value of board) {
    if (value >= 1 && value <= 9) counts[value] += 1;
  }
  return counts;
}

export function serializeGame(state: GameState): string {
  return JSON.stringify(state);
}

export function deserializeGame(raw: string): GameState | null {
  try {
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !Array.isArray(parsed.puzzle) || !DIFFICULTIES.includes(parsed.difficulty)) return null;
    const spec = specForDifficulty(parsed.difficulty);
    if (parsed.puzzle.length !== spec.cells) return null;
    if (!Array.isArray(parsed.solution) || parsed.solution.length !== spec.cells) return null;
    if (!Array.isArray(parsed.board) || parsed.board.length !== spec.cells) return null;
    if (!Array.isArray(parsed.history)) return null;
    if (parsed.strikes < 0 || parsed.strikes > MAX_STRIKES) return null;
    if (typeof parsed.hintsRemaining !== "number") parsed.hintsRemaining = STARTING_HINTS;
    if (parsed.hintsRemaining < 0 || parsed.hintsRemaining > MAX_HINTS) return null;
    if (typeof parsed.dailyDate !== "string") parsed.dailyDate = null;
    if (typeof parsed.elapsedMs !== "number" || !Number.isFinite(parsed.elapsedMs) || parsed.elapsedMs < 0) {
      parsed.elapsedMs = 0;
    }
    if (parsed.status !== "playing" && parsed.status !== "won" && parsed.status !== "lost") {
      parsed.status = "playing";
    }
    if (typeof parsed.lastWrongIndex !== "number") parsed.lastWrongIndex = null;
    if (typeof parsed.camp !== "number" || !Number.isInteger(parsed.camp) || parsed.camp < 1 || parsed.camp > 100) {
      parsed.camp = parsed.dailyDate ? null : 1;
    }
    if (parsed.dailyDate) parsed.camp = null;
    return parsed;
  } catch {
    return null;
  }
}
