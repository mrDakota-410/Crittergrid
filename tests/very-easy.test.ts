import { describe, expect, it } from "vitest";
import { createGame, placeAnimal, selectCell, startGame } from "../src/game";
import { emptyProgress, normalizeProgress, recordWin } from "../src/progress";
import {
  boxOf,
  clueCount,
  colOf,
  countSolutions,
  generatePuzzle,
  isCompleteValid,
  isValidPartial,
  mulberry32,
  rowOf,
  sameUnit,
  solve,
  solveByLogic,
} from "../src/sudoku";

function boxCells(box: number): number[] {
  const boxRow = (box / 2) | 0;
  const boxCol = box % 2;
  const cells: number[] = [];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      cells.push((boxRow * 2 + r) * 6 + (boxCol * 3 + c));
    }
  }
  return cells;
}

describe("very easy 6x6", () => {
  it("generates a unique 6x6 puzzle using animals 1 through 6", () => {
    const { puzzle, solution } = generatePuzzle("very-easy", mulberry32(64));
    expect(puzzle).toHaveLength(36);
    expect(solution).toHaveLength(36);
    expect(isCompleteValid(solution)).toBe(true);
    expect(isValidPartial(puzzle)).toBe(true);
    expect(countSolutions(puzzle, 2)).toBe(1);
    expect(solve(puzzle)).toEqual(solution);
    expect(solveByLogic(puzzle)).toEqual(solution);
    expect(solution.every((value) => value >= 1 && value <= 6)).toBe(true);

    for (let i = 0; i < 6; i++) {
      const row = solution.slice(i * 6, i * 6 + 6).sort();
      const col = Array.from({ length: 6 }, (_, r) => solution[r * 6 + i]).sort();
      const box = boxCells(i).map((index) => solution[index]).sort();
      expect(row).toEqual([1, 2, 3, 4, 5, 6]);
      expect(col).toEqual([1, 2, 3, 4, 5, 6]);
      expect(box).toEqual([1, 2, 3, 4, 5, 6]);
    }

    const clues = clueCount(puzzle);
    expect(clues).toBeGreaterThanOrEqual(20);
    expect(clues).toBeLessThanOrEqual(22);
  });

  it("treats 2x3 boxes as peers on a 6x6 board", () => {
    expect(rowOf(8, 6)).toBe(1);
    expect(colOf(8, 6)).toBe(2);
    expect(boxOf(0, 6)).toBe(0);
    expect(boxOf(2, 6)).toBe(0);
    expect(boxOf(3, 6)).toBe(1);
    expect(boxOf(8, 6)).toBe(0);
    expect(boxOf(9, 6)).toBe(1);
    expect(boxOf(12, 6)).toBe(2);
    expect(sameUnit(0, 8, 6)).toBe(true);
    expect(boxOf(0, 6)).not.toBe(boxOf(3, 6));
    expect(sameUnit(0, 15, 6)).toBe(false);
    expect(sameUnit(0, 6, 6)).toBe(true);
    expect(sameUnit(0, 1, 6)).toBe(true);
  });

  it("rejects animals outside the first six and starts a 36-cell game", () => {
    let game = startGame("very-easy", mulberry32(9));
    expect(game.board).toHaveLength(36);
    const index = game.board.findIndex((value) => value === 0);
    game = selectCell(game, index);
    expect(placeAnimal(game, 7).placed).toBe(false);
    expect(placeAnimal(game, game.solution[index]).placed).toBe(true);
  });

  it("tracks Very Easy completions without dropping saved counts for the other levels", () => {
    const restored = normalizeProgress({
      dailyCompletedDates: ["2026-12-25"],
      levelCompleted: { easy: 4, medium: 2, hard: 1, expert: 3 },
    });
    expect(restored.levelCompleted).toEqual({
      "very-easy": 0,
      easy: 4,
      medium: 2,
      hard: 1,
      expert: 3,
    });

    const next = recordWin(restored, { difficulty: "very-easy", dailyDate: null, today: "2026-12-26" });
    expect(next.levelCompleted["very-easy"]).toBe(1);
    expect(next.levelCompleted.easy).toBe(4);
    expect(emptyProgress().levelCompleted["very-easy"]).toBe(0);
  });

  it("can finish a Very Easy board", () => {
    let game = createGame(generatePuzzle("very-easy", mulberry32(3)));
    for (let i = 0; i < game.board.length; i++) {
      if (game.puzzle[i]) continue;
      game = selectCell(game, i);
      game = placeAnimal(game, game.solution[i]).state;
    }
    expect(game.status).toBe("won");
  });
});
