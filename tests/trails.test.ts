import { describe, expect, it } from "vitest";
import {
  CAMP_COUNT,
  campSeed,
  clearedCampCount,
  emptyTrailProgress,
  generateCampPuzzle,
  isCampUnlocked,
  mergeTrailProgress,
  nextCamp,
  recordCampClear,
  starsForStrikes,
  trailHintBonus,
} from "../src/trails";
import { CLUE_TARGET, clueCount, countSolutions, solve } from "../src/sudoku";

describe("camp trails", () => {
  it("builds the same unique puzzle for a difficulty and camp every time", () => {
    const first = generateCampPuzzle("easy", 7);
    const second = generateCampPuzzle("easy", 7);
    const other = generateCampPuzzle("easy", 8);
    expect(campSeed("easy", 7)).toBe(campSeed("easy", 7));
    expect(first.puzzle).toEqual(second.puzzle);
    expect(first.solution).toEqual(second.solution);
    expect(first.puzzle).not.toEqual(other.puzzle);
    expect(countSolutions(first.puzzle, 2)).toBe(1);
    expect(solve(first.puzzle)).toEqual(first.solution);
    expect(clueCount(first.puzzle)).toBeGreaterThanOrEqual(CLUE_TARGET.easy);
    expect(clueCount(first.puzzle)).toBeLessThanOrEqual(CLUE_TARGET.easy + 4);
  });

  it("keeps later camps locked until the previous camp is cleared", () => {
    let trail = emptyTrailProgress();
    expect(isCampUnlocked(trail, "easy", 1)).toBe(true);
    expect(isCampUnlocked(trail, "easy", 2)).toBe(false);
    expect(nextCamp(trail, "easy")).toBe(1);

    trail = recordCampClear(trail, "easy", 1, 3, 42_000).trail;
    expect(isCampUnlocked(trail, "easy", 2)).toBe(true);
    expect(isCampUnlocked(trail, "easy", 3)).toBe(false);
    expect(clearedCampCount(trail, "easy")).toBe(1);
    expect(nextCamp(trail, "easy")).toBe(2);
  });

  it("awards stars from mistakes and a one-time hint on every tenth camp", () => {
    expect(starsForStrikes(0)).toBe(3);
    expect(starsForStrikes(1)).toBe(2);
    expect(starsForStrikes(2)).toBe(1);
    expect(starsForStrikes(3)).toBe(0);

    let trail = emptyTrailProgress();
    for (let camp = 1; camp <= 9; camp++) {
      trail = recordCampClear(trail, "medium", camp, 2, 60_000).trail;
    }
    const reward = recordCampClear(trail, "medium", 10, 3, 55_000);
    expect(reward.awardedHint).toBe(true);
    expect(trailHintBonus(reward.trail, "medium")).toBe(1);

    const replay = recordCampClear(reward.trail, "medium", 10, 3, 40_000);
    expect(replay.awardedHint).toBe(false);
    expect(replay.trail.camps.medium["10"]).toEqual({ stars: 3, bestMs: 40_000 });
    expect(CAMP_COUNT).toBe(100);
  });

  it("merges cloud trail progress by max stars, faster times, and awarded hints", () => {
    const local = recordCampClear(emptyTrailProgress(), "hard", 1, 2, 90_000).trail;
    let cloud = recordCampClear(emptyTrailProgress(), "hard", 1, 3, 120_000).trail;
    cloud = recordCampClear(cloud, "hard", 2, 1, 80_000).trail;
    const merged = mergeTrailProgress(local, cloud);
    expect(merged.camps.hard["1"]).toEqual({ stars: 3, bestMs: 90_000 });
    expect(merged.camps.hard["2"]).toEqual({ stars: 1, bestMs: 80_000 });
    expect(isCampUnlocked(merged, "hard", 3)).toBe(true);
  });
});
