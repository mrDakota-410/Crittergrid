import { describe, expect, it } from "vitest";
import { STARTING_HINTS } from "../src/game";
import {
  BONUS_HINTS,
  dailyCompletedCount,
  dailyRandom,
  emptyProgress,
  formatBestTime,
  hintsForDate,
  mergeProgress,
  normalizeProgress,
  parseProgressJson,
  recordBestTime,
  recordDailyBestTime,
  recordWin,
  totalCompleted,
} from "../src/progress";
import { CLUE_TARGET, clueCount, countSolutions, generatePuzzle, solveByLogic } from "../src/sudoku";

describe("daily puzzle and progress", () => {
  it("builds the same unique Easy daily puzzle for a given local date", () => {
    const first = generatePuzzle("easy", dailyRandom("2026-12-26"));
    const second = generatePuzzle("easy", dailyRandom("2026-12-26"));
    const otherDay = generatePuzzle("easy", dailyRandom("2026-12-27"));

    expect(first.puzzle).toEqual(second.puzzle);
    expect(first.solution).toEqual(second.solution);
    expect(first.puzzle).not.toEqual(otherDay.puzzle);
    expect(countSolutions(first.puzzle, 2)).toBe(1);
    expect(solveByLogic(first.puzzle)).toEqual(first.solution);
    expect(clueCount(first.puzzle)).toBeGreaterThanOrEqual(CLUE_TARGET.easy);
    expect(clueCount(first.puzzle)).toBeLessThanOrEqual(CLUE_TARGET.easy + 4);
  });

  it("unlocks the +1 hint bonus on the completion date and expires it the next day", () => {
    const today = "2026-12-26";
    const tomorrow = "2026-12-27";
    let progress = emptyProgress();
    expect(hintsForDate(progress, today)).toBe(STARTING_HINTS);

    progress = recordWin(progress, { difficulty: "easy", dailyDate: today, today });
    expect(hintsForDate(progress, today)).toBe(BONUS_HINTS);
    expect(hintsForDate(progress, today)).toBe(4);
    expect(hintsForDate(progress, tomorrow)).toBe(STARTING_HINTS);
  });

  it("counts a daily win once per date and keeps level counts separate", () => {
    const today = "2026-12-26";
    let progress = emptyProgress();

    progress = recordWin(progress, { difficulty: "easy", dailyDate: today, today });
    progress = recordWin(progress, { difficulty: "easy", dailyDate: today, today });
    expect(dailyCompletedCount(progress)).toBe(1);
    expect(progress.levelCompleted.easy).toBe(0);

    progress = recordWin(progress, { difficulty: "easy", dailyDate: null, today });
    progress = recordWin(progress, { difficulty: "medium", dailyDate: null, today });
    progress = recordWin(progress, { difficulty: "medium", dailyDate: null, today });
    progress = recordWin(progress, { difficulty: "hard", dailyDate: null, today });
    progress = recordWin(progress, { difficulty: "expert", dailyDate: null, today });

    expect(progress.levelCompleted).toEqual({ "very-easy": 0, easy: 1, medium: 2, hard: 1, expert: 1 });
    expect(dailyCompletedCount(progress)).toBe(1);
    expect(totalCompleted(progress)).toBe(6);
  });

  it("keeps the fastest completion time for each level", () => {
    let progress = emptyProgress();
    const first = recordBestTime(progress, "very-easy", 90_000);
    expect(first.isNewBest).toBe(true);
    progress = first.progress;
    expect(progress.bestTimes["very-easy"]).toBe(90_000);

    const slower = recordBestTime(progress, "very-easy", 120_000);
    expect(slower.isNewBest).toBe(false);
    expect(slower.progress.bestTimes["very-easy"]).toBe(90_000);

    const faster = recordBestTime(progress, "very-easy", 45_000);
    expect(faster.isNewBest).toBe(true);
    expect(faster.progress.bestTimes["very-easy"]).toBe(45_000);
    expect(faster.progress.bestTimes.easy).toBeNull();

    const restored = normalizeProgress({
      dailyCompletedDates: ["2026-12-25"],
      levelCompleted: { easy: 4, medium: 2, hard: 1, expert: 3 },
    });
    expect(restored.levelCompleted.easy).toBe(4);
    expect(restored.bestTimes).toEqual({
      "very-easy": null,
      easy: null,
      medium: null,
      hard: null,
      expert: null,
    });
    expect(restored.dailyBestTime).toBeNull();
  });

  it("keeps saved best times and records a faster daily completion", () => {
    const restored = normalizeProgress({
      dailyCompletedDates: ["2026-12-25"],
      levelCompleted: { "very-easy": 2, easy: 4, medium: 2, hard: 1, expert: 3 },
      bestTimes: { "very-easy": 80_000, easy: 125_000, medium: 200_000, hard: 240_000, expert: 300_000 },
      dailyBestTime: 150_000,
    });
    expect(restored.levelCompleted.easy).toBe(4);
    expect(restored.bestTimes.easy).toBe(125_000);
    expect(restored.dailyBestTime).toBe(150_000);
    expect(formatBestTime(null)).toBe("—");
    expect(formatBestTime(102_000)).toBe("01:42");

    const slower = recordDailyBestTime(restored, 180_000);
    expect(slower.isNewBest).toBe(false);
    expect(slower.progress.dailyBestTime).toBe(150_000);

    const faster = recordDailyBestTime(restored, 90_000);
    expect(faster.isNewBest).toBe(true);
    expect(faster.progress.dailyBestTime).toBe(90_000);
    expect(faster.progress.bestTimes.easy).toBe(125_000);
  });

  it("merges cloud progress by keeping higher counts, faster times, and daily dates", () => {
    const local = normalizeProgress({
      dailyCompletedDates: ["2026-12-25"],
      levelCompleted: { "very-easy": 1, easy: 4, medium: 1, hard: 0, expert: 2 },
      bestTimes: { "very-easy": 90_000, easy: null, medium: 200_000, hard: null, expert: 300_000 },
      dailyBestTime: 150_000,
    });
    const cloud = normalizeProgress({
      dailyCompletedDates: ["2026-12-26"],
      levelCompleted: { "very-easy": 3, easy: 2, medium: 5, hard: 1, expert: 1 },
      bestTimes: { "very-easy": 70_000, easy: 110_000, medium: 240_000, hard: 180_000, expert: null },
      dailyBestTime: null,
    });

    const merged = mergeProgress(local, cloud);
    expect(merged.levelCompleted).toEqual({
      "very-easy": 3,
      easy: 4,
      medium: 5,
      hard: 1,
      expert: 2,
    });
    expect(merged.bestTimes).toEqual({
      "very-easy": 70_000,
      easy: 110_000,
      medium: 200_000,
      hard: 180_000,
      expert: 300_000,
    });
    expect(merged.dailyBestTime).toBe(150_000);
    expect(merged.dailyCompletedDates).toEqual(["2026-12-25", "2026-12-26"]);
    expect(dailyCompletedCount(merged)).toBe(2);
    expect(hintsForDate(merged, "2026-12-26")).toBe(BONUS_HINTS);
  });

  it("treats invalid cloud JSON as empty progress", () => {
    const local = normalizeProgress({
      dailyCompletedDates: ["2026-12-26"],
      levelCompleted: { easy: 4 },
      bestTimes: { easy: 102_000 },
    });
    expect(parseProgressJson("{not json")).toEqual(emptyProgress());
    expect(parseProgressJson(null)).toEqual(emptyProgress());
    expect(mergeProgress(local, parseProgressJson("nope"))).toEqual(local);
  });

  it("does not award today's bonus for finishing a previous day's daily puzzle", () => {
    const progress = recordWin(emptyProgress(), {
      difficulty: "easy",
      dailyDate: "2026-12-25",
      today: "2026-12-26",
    });
    expect(dailyCompletedCount(progress)).toBe(0);
    expect(hintsForDate(progress, "2026-12-26")).toBe(STARTING_HINTS);
  });
});
