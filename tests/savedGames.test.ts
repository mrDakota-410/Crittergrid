import { describe, expect, it } from "vitest";
import { createGame, placeAnimal, selectCell } from "../src/game";
import {
  clearSavedGame,
  discardStaleDaily,
  emptySaveBank,
  getSavedGame,
  mergeSaveBanks,
  migrateLegacySave,
  parseSaveBankJson,
  putSavedGame,
  serializeSaveBank,
} from "../src/savedGames";
import { generatePuzzle, mulberry32 } from "../src/sudoku";

function playing(difficulty: "very-easy" | "easy" | "medium", seed: number, dailyDate: string | null = null) {
  const game = createGame(generatePuzzle(difficulty === "very-easy" ? "very-easy" : difficulty, mulberry32(seed)), 3, dailyDate);
  const index = game.board.findIndex((value) => value === 0);
  return placeAnimal(selectCell(game, index), game.solution[index]).state;
}

describe("per-level saved games", () => {
  it("saves and resumes each level without mixing boards", () => {
    let bank = emptySaveBank();
    const easy = playing("easy", 3);
    const medium = playing("medium", 4);
    bank = putSavedGame(bank, easy, 10);
    bank = putSavedGame(bank, medium, 20);

    expect(getSavedGame(bank, "easy", "2026-12-26")?.board).toEqual(easy.board);
    expect(getSavedGame(bank, "medium", "2026-12-26")?.board).toEqual(medium.board);
    expect(getSavedGame(bank, "hard", "2026-12-26")).toBeNull();
  });

  it("keeps the first level after switching to another slot", () => {
    let bank = emptySaveBank();
    const first = playing("easy", 5);
    bank = putSavedGame(bank, first, 30);
    const second = playing("medium", 6);
    bank = putSavedGame(bank, second, 40);

    const resumed = getSavedGame(bank, "easy", "2026-12-26");
    expect(resumed?.board).toEqual(first.board);
    expect(resumed?.history).toEqual(first.history);
    expect(resumed?.elapsedMs).toBe(first.elapsedMs);
  });

  it("clears a slot on win, loss, or a new game reset", () => {
    let bank = putSavedGame(emptySaveBank(), playing("easy", 7), 50);
    bank = clearSavedGame(bank, "easy", 60);
    expect(getSavedGame(bank, "easy", "2026-12-26")).toBeNull();
    expect(bank.cleared.easy).toBe(60);

    const won = { ...playing("easy", 7), status: "won" as const };
    bank = putSavedGame(bank, won, 70);
    expect(getSavedGame(bank, "easy", "2026-12-26")).toBeNull();
  });

  it("discards a daily save from a previous date", () => {
    const yesterday = playing("easy", 8, "2026-12-25");
    let bank = putSavedGame(emptySaveBank(), yesterday, 80);
    expect(getSavedGame(bank, "daily", "2026-12-26")).toBeNull();

    bank = discardStaleDaily(bank, "2026-12-26", 90);
    expect(bank.slots.daily).toBeUndefined();
    expect(bank.cleared.daily).toBe(90);

    const today = playing("easy", 9, "2026-12-26");
    bank = putSavedGame(bank, today, 100);
    expect(getSavedGame(bank, "daily", "2026-12-26")?.dailyDate).toBe("2026-12-26");
  });

  it("merges cloud saves by newer timestamp and does not revive a cleared slot", () => {
    const localGame = playing("easy", 10);
    const cloudGame = playing("easy", 11);
    const local = putSavedGame(emptySaveBank(), localGame, 200);
    const newerCloud = putSavedGame(emptySaveBank(), cloudGame, 300);
    expect(mergeSaveBanks(local, newerCloud).slots.easy?.game.board).toEqual(cloudGame.board);

    const clearedLocal = clearSavedGame(local, "easy", 400);
    const staleCloud = putSavedGame(emptySaveBank(), cloudGame, 350);
    const merged = mergeSaveBanks(clearedLocal, staleCloud);
    expect(merged.slots.easy).toBeUndefined();
    expect(merged.cleared.easy).toBe(400);

    const revivedCloud = putSavedGame(emptySaveBank(), cloudGame, 500);
    expect(mergeSaveBanks(clearedLocal, revivedCloud).slots.easy?.game.board).toEqual(cloudGame.board);
  });

  it("migrates a legacy single-game save and ignores invalid JSON", () => {
    const legacy = playing("very-easy", 12);
    const migrated = migrateLegacySave(emptySaveBank(), JSON.stringify(legacy), 15);
    expect(getSavedGame(migrated, "very-easy", "2026-12-26")?.board).toEqual(legacy.board);
    expect(parseSaveBankJson("{bad")).toEqual(emptySaveBank());
    expect(parseSaveBankJson(serializeSaveBank(migrated)).slots["very-easy"]?.game.board).toEqual(legacy.board);
  });
});
