export type Difficulty = "very-easy" | "easy" | "medium" | "hard" | "expert";

export const DIFFICULTIES: Difficulty[] = ["very-easy", "easy", "medium", "hard", "expert"];

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  "very-easy": "Very Easy",
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  expert: "Expert",
};

export const DIFFICULTY_BLURB: Record<Difficulty, string> = {
  "very-easy": "6 animals",
  easy: "Lots of clues. A gentle start.",
  medium: "A balanced puzzle.",
  hard: "Fewer clues. Think carefully.",
  expert: "Sparse clues. A real challenge.",
};

export const CLUE_TARGET: Record<Difficulty, number> = {
  "very-easy": 21,
  easy: 42,
  medium: 34,
  hard: 28,
  expert: 24,
};

export interface GridSpec {
  size: 6 | 9;
  boxRows: number;
  boxCols: number;
  cells: number;
  maxValue: number;
}

export type Grid = number[];

export interface Puzzle {
  difficulty: Difficulty;
  puzzle: Grid;
  solution: Grid;
}

export function specForSize(size: number): GridSpec {
  if (size === 6) {
    return { size: 6, boxRows: 2, boxCols: 3, cells: 36, maxValue: 6 };
  }
  return { size: 9, boxRows: 3, boxCols: 3, cells: 81, maxValue: 9 };
}

export function specForDifficulty(difficulty: Difficulty): GridSpec {
  return specForSize(difficulty === "very-easy" ? 6 : 9);
}

export function specForGrid(grid: Grid): GridSpec {
  return specForSize(grid.length === 36 ? 6 : 9);
}

export function cloneGrid(grid: Grid): Grid {
  return grid.slice();
}

export function emptyGrid(size = 9): Grid {
  return Array.from({ length: size * size }, () => 0);
}

export function rowOf(index: number, size = 9): number {
  return (index / size) | 0;
}

export function colOf(index: number, size = 9): number {
  return index % size;
}

export function boxOf(index: number, size = 9): number {
  const spec = specForSize(size);
  const r = rowOf(index, spec.size);
  const c = colOf(index, spec.size);
  const boxesAcross = spec.size / spec.boxCols;
  return ((r / spec.boxRows) | 0) * boxesAcross + ((c / spec.boxCols) | 0);
}

export function sameUnit(a: number, b: number, size = 9): boolean {
  return rowOf(a, size) === rowOf(b, size) || colOf(a, size) === colOf(b, size) || boxOf(a, size) === boxOf(b, size);
}

function bit(value: number): number {
  return 1 << value;
}

function valueMask(maxValue: number): number {
  return ((1 << (maxValue + 1)) - 1) & ~1;
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const next = items.slice();
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

interface Masks {
  rows: number[];
  cols: number[];
  boxes: number[];
  spec: GridSpec;
}

function masksFrom(grid: Grid): Masks {
  const spec = specForGrid(grid);
  const rows = Array(spec.size).fill(0);
  const cols = Array(spec.size).fill(0);
  const boxes = Array(spec.size).fill(0);
  for (let i = 0; i < spec.cells; i++) {
    const value = grid[i];
    if (!value) continue;
    const flag = bit(value);
    rows[rowOf(i, spec.size)] |= flag;
    cols[colOf(i, spec.size)] |= flag;
    boxes[boxOf(i, spec.size)] |= flag;
  }
  return { rows, cols, boxes, spec };
}

function candidateMask(masks: Masks, index: number): number {
  const size = masks.spec.size;
  const used = masks.rows[rowOf(index, size)] | masks.cols[colOf(index, size)] | masks.boxes[boxOf(index, size)];
  return valueMask(masks.spec.maxValue) & ~used;
}

function popcount(mask: number): number {
  let n = 0;
  let m = mask;
  while (m) {
    m &= m - 1;
    n++;
  }
  return n;
}

function place(grid: Grid, masks: Masks, index: number, value: number): void {
  grid[index] = value;
  const flag = bit(value);
  const size = masks.spec.size;
  masks.rows[rowOf(index, size)] |= flag;
  masks.cols[colOf(index, size)] |= flag;
  masks.boxes[boxOf(index, size)] |= flag;
}

function unplace(grid: Grid, masks: Masks, index: number, value: number): void {
  grid[index] = 0;
  const flag = bit(value);
  const size = masks.spec.size;
  masks.rows[rowOf(index, size)] ^= flag;
  masks.cols[colOf(index, size)] ^= flag;
  masks.boxes[boxOf(index, size)] ^= flag;
}

function findBestEmpty(grid: Grid, masks: Masks): { index: number; mask: number; count: number } | null {
  let bestIndex = -1;
  let bestMask = 0;
  let bestCount = masks.spec.maxValue + 1;
  for (let i = 0; i < masks.spec.cells; i++) {
    if (grid[i]) continue;
    const mask = candidateMask(masks, i);
    const count = popcount(mask);
    if (count === 0) return { index: i, mask: 0, count: 0 };
    if (count < bestCount) {
      bestIndex = i;
      bestMask = mask;
      bestCount = count;
      if (count === 1) break;
    }
  }
  if (bestIndex === -1) return null;
  return { index: bestIndex, mask: bestMask, count: bestCount };
}

export function isCompleteValid(grid: Grid): boolean {
  const spec = specForGrid(grid);
  if (grid.length !== spec.cells) return false;
  const masks = masksFrom(emptyGrid(spec.size));
  for (let i = 0; i < spec.cells; i++) {
    const value = grid[i];
    if (value < 1 || value > spec.maxValue) return false;
    const mask = candidateMask(masks, i);
    if ((mask & bit(value)) === 0) return false;
    const flag = bit(value);
    masks.rows[rowOf(i, spec.size)] |= flag;
    masks.cols[colOf(i, spec.size)] |= flag;
    masks.boxes[boxOf(i, spec.size)] |= flag;
  }
  return true;
}

export function isValidPartial(grid: Grid): boolean {
  const spec = specForGrid(grid);
  if (grid.length !== spec.cells) return false;
  const seen = masksFrom(emptyGrid(spec.size));
  for (let i = 0; i < spec.cells; i++) {
    const value = grid[i];
    if (!value) continue;
    if (value < 1 || value > spec.maxValue) return false;
    const mask = candidateMask(seen, i);
    if ((mask & bit(value)) === 0) return false;
    const flag = bit(value);
    seen.rows[rowOf(i, spec.size)] |= flag;
    seen.cols[colOf(i, spec.size)] |= flag;
    seen.boxes[boxOf(i, spec.size)] |= flag;
  }
  return true;
}

export function countSolutions(grid: Grid, limit = 2): number {
  const work = cloneGrid(grid);
  const masks = masksFrom(work);
  let count = 0;

  const search = (): boolean => {
    const best = findBestEmpty(work, masks);
    if (!best) {
      count += 1;
      return count >= limit;
    }
    if (best.count === 0) return false;
    for (let value = 1; value <= masks.spec.maxValue; value++) {
      if ((best.mask & bit(value)) === 0) continue;
      place(work, masks, best.index, value);
      if (search()) {
        unplace(work, masks, best.index, value);
        return true;
      }
      unplace(work, masks, best.index, value);
    }
    return false;
  };

  search();
  return count;
}

export function solve(grid: Grid): Grid | null {
  const work = cloneGrid(grid);
  const masks = masksFrom(work);

  const search = (): boolean => {
    const best = findBestEmpty(work, masks);
    if (!best) return true;
    if (best.count === 0) return false;
    for (let value = 1; value <= masks.spec.maxValue; value++) {
      if ((best.mask & bit(value)) === 0) continue;
      place(work, masks, best.index, value);
      if (search()) return true;
      unplace(work, masks, best.index, value);
    }
    return false;
  };

  return search() ? work : null;
}

function fillBoard(random: () => number, spec: GridSpec): Grid {
  const grid = emptyGrid(spec.size);
  const masks = masksFrom(grid);
  const values = Array.from({ length: spec.maxValue }, (_, i) => i + 1);

  const search = (): boolean => {
    const best = findBestEmpty(grid, masks);
    if (!best) return true;
    if (best.count === 0) return false;
    const choices = shuffle(
      values.filter((value) => (best.mask & bit(value)) !== 0),
      random,
    );
    for (const value of choices) {
      place(grid, masks, best.index, value);
      if (search()) return true;
      unplace(grid, masks, best.index, value);
    }
    return false;
  };

  if (!search()) {
    throw new Error("Failed to generate a complete puzzle board");
  }
  return grid;
}

function units(spec: GridSpec): number[][] {
  const list: number[][] = [];
  for (let r = 0; r < spec.size; r++) {
    list.push(Array.from({ length: spec.size }, (_, c) => r * spec.size + c));
  }
  for (let c = 0; c < spec.size; c++) {
    list.push(Array.from({ length: spec.size }, (_, r) => r * spec.size + c));
  }
  const boxesDown = spec.size / spec.boxRows;
  const boxesAcross = spec.size / spec.boxCols;
  for (let br = 0; br < boxesDown; br++) {
    for (let bc = 0; bc < boxesAcross; bc++) {
      const cells: number[] = [];
      for (let r = 0; r < spec.boxRows; r++) {
        for (let c = 0; c < spec.boxCols; c++) {
          cells.push((br * spec.boxRows + r) * spec.size + (bc * spec.boxCols + c));
        }
      }
      list.push(cells);
    }
  }
  return list;
}

export function solveByLogic(grid: Grid): Grid | null {
  const work = cloneGrid(grid);
  const masks = masksFrom(work);
  const unitList = units(masks.spec);
  let progress = true;

  while (progress) {
    progress = false;

    for (let i = 0; i < masks.spec.cells; i++) {
      if (work[i]) continue;
      const mask = candidateMask(masks, i);
      if (mask === 0) return null;
      if (popcount(mask) === 1) {
        const value = 31 - Math.clz32(mask);
        place(work, masks, i, value);
        progress = true;
      }
    }

    for (const unit of unitList) {
      for (let value = 1; value <= masks.spec.maxValue; value++) {
        const flag = bit(value);
        let found = -1;
        let hits = 0;
        let already = false;
        for (const index of unit) {
          if (work[index] === value) {
            already = true;
            break;
          }
          if (!work[index] && (candidateMask(masks, index) & flag) !== 0) {
            hits += 1;
            found = index;
          }
        }
        if (already) continue;
        if (hits === 0) return null;
        if (hits === 1 && found >= 0) {
          place(work, masks, found, value);
          progress = true;
        }
      }
    }
  }

  return work.every((value) => value !== 0) ? work : null;
}

export function clueCount(grid: Grid): number {
  return grid.reduce((sum, value) => sum + (value ? 1 : 0), 0);
}

export function generatePuzzle(difficulty: Difficulty, random: () => number = Math.random): Puzzle {
  const spec = specForDifficulty(difficulty);
  const target = CLUE_TARGET[difficulty];
  const preferLogic = difficulty === "easy" || difficulty === "very-easy";
  const preferSearch = difficulty === "expert" || difficulty === "hard";

  let best: Puzzle | null = null;

  for (let attempt = 0; attempt < 8; attempt++) {
    const solution = fillBoard(random, spec);
    const puzzle = cloneGrid(solution);
    const order = shuffle(
      Array.from({ length: spec.cells }, (_, i) => i),
      random,
    );

    for (const index of order) {
      if (clueCount(puzzle) <= target) break;
      const backup = puzzle[index];
      puzzle[index] = 0;
      const unique = countSolutions(puzzle, 2) === 1;
      const logicOk = !preferLogic || solveByLogic(puzzle) !== null;
      if (!unique || !logicOk) {
        puzzle[index] = backup;
      }
    }

    const candidate: Puzzle = {
      difficulty,
      puzzle,
      solution,
    };

    if (!best || clueCount(puzzle) < clueCount(best.puzzle)) {
      best = candidate;
    }

    const clues = clueCount(puzzle);
    const logicSolved = solveByLogic(puzzle) !== null;
    if (preferLogic && clues <= target + 4 && logicSolved) return candidate;
    if (!preferLogic && !preferSearch && clues <= target + 2) return candidate;
    if (preferSearch && clues <= target + 2 && (difficulty !== "expert" || !logicSolved)) {
      return candidate;
    }
  }

  if (!best) {
    throw new Error("Failed to generate a puzzle");
  }
  return best;
}

export function gridsEqual(a: Grid, b: Grid): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

export function isSolved(board: Grid, solution: Grid): boolean {
  return gridsEqual(board, solution);
}

export function nextDifficulty(difficulty: Difficulty): Difficulty | null {
  const index = DIFFICULTIES.indexOf(difficulty);
  return index >= 0 && index < DIFFICULTIES.length - 1 ? DIFFICULTIES[index + 1] : null;
}
