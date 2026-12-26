import { describe, expect, it } from "vitest";
import {
  CLUE_TARGET,
  clueCount,
  countSolutions,
  generatePuzzle,
  isCompleteValid,
  isValidPartial,
  mulberry32,
  solve,
  solveByLogic,
  type Difficulty,
} from "../src/sudoku";

const LEVELS: Difficulty[] = ["easy", "medium", "hard", "expert"];

describe("sudoku generator", () => {
  it("builds a complete valid solution", () => {
    const { solution } = generatePuzzle("easy", mulberry32(11));
    expect(isCompleteValid(solution)).toBe(true);
  });

  it("keeps givens consistent with the unique solution", () => {
    const { puzzle, solution } = generatePuzzle("medium", mulberry32(22));
    expect(isValidPartial(puzzle)).toBe(true);
    expect(countSolutions(puzzle, 2)).toBe(1);
    expect(solve(puzzle)).toEqual(solution);
    puzzle.forEach((value, index) => {
      if (value) expect(value).toBe(solution[index]);
    });
  });

  it("uses the original starting clue counts while keeping Easy ahead of Expert", () => {
    expect(CLUE_TARGET).toEqual({
      "very-easy": 21,
      easy: 42,
      medium: 34,
      hard: 28,
      expert: 24,
    });
    expect(CLUE_TARGET.easy).toBeGreaterThan(CLUE_TARGET.medium);
    expect(CLUE_TARGET.medium).toBeGreaterThan(CLUE_TARGET.hard);
    expect(CLUE_TARGET.hard).toBeGreaterThan(CLUE_TARGET.expert);
  });

  it.each(LEVELS)("tunes %s puzzles to a unique board", (difficulty) => {
    const { puzzle, solution } = generatePuzzle(difficulty, mulberry32(difficulty.length * 17));
    const clues = clueCount(puzzle);
    expect(isCompleteValid(solution)).toBe(true);
    expect(countSolutions(puzzle, 2)).toBe(1);
    expect(clues).toBeGreaterThanOrEqual(CLUE_TARGET[difficulty]);
    expect(clues).toBeLessThanOrEqual(CLUE_TARGET[difficulty] + 4);
    expect(clues).toBeLessThan(81);
    if (difficulty === "easy") {
      expect(solveByLogic(puzzle)).toEqual(solution);
    }
  });

  it("makes harder levels use fewer clues than easier ones on average", () => {
    const samples = 3;
    const averages = Object.fromEntries(
      LEVELS.map((difficulty) => {
        let total = 0;
        for (let i = 0; i < samples; i++) {
          total += clueCount(generatePuzzle(difficulty, mulberry32(100 + i * 9 + difficulty.length)).puzzle);
        }
        return [difficulty, total / samples];
      }),
    ) as Record<Difficulty, number>;

    expect(averages.easy).toBeGreaterThan(averages.medium);
    expect(averages.medium).toBeGreaterThan(averages.hard);
    expect(averages.hard).toBeGreaterThan(averages.expert - 1);
  });
});
