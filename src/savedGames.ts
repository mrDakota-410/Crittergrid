import { deserializeGame, serializeGame, type GameState } from "./game";
import type { Difficulty } from "./sudoku";

export const SAVES_KEY = "crittergrid-saves-v1";
export const LEGACY_SAVE_KEY = "animal-sudoku-save-v1";

export const SAVE_SLOTS = ["very-easy", "easy", "medium", "hard", "expert", "daily"] as const;
export type SaveSlot = (typeof SAVE_SLOTS)[number];

export interface SavedGameRecord {
  updatedAt: number;
  game: GameState;
}

export interface SaveBank {
  slots: Partial<Record<SaveSlot, SavedGameRecord>>;
  cleared: Partial<Record<SaveSlot, number>>;
}

export function emptySaveBank(): SaveBank {
  return { slots: {}, cleared: {} };
}

export function isSaveSlot(value: unknown): value is SaveSlot {
  return typeof value === "string" && (SAVE_SLOTS as readonly string[]).includes(value);
}

export function slotForGame(game: GameState): SaveSlot {
  return game.dailyDate ? "daily" : game.difficulty;
}

export function slotForDifficulty(difficulty: Difficulty): SaveSlot {
  return difficulty;
}

function readTimestamp(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;
}

function normalizeRecord(value: unknown): SavedGameRecord | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as { updatedAt?: unknown; game?: unknown };
  const updatedAt = readTimestamp(raw.updatedAt);
  if (updatedAt === null) return null;
  const game = deserializeGame(typeof raw.game === "string" ? raw.game : JSON.stringify(raw.game ?? null));
  if (!game || game.status !== "playing") return null;
  return { updatedAt, game };
}

export function normalizeSaveBank(value: unknown): SaveBank {
  const bank = emptySaveBank();
  if (!value || typeof value !== "object") return bank;
  const raw = value as { slots?: unknown; cleared?: unknown; savedGames?: unknown; clearedSlots?: unknown };
  const slots = (raw.slots ?? raw.savedGames) as Record<string, unknown> | undefined;
  const cleared = (raw.cleared ?? raw.clearedSlots) as Record<string, unknown> | undefined;
  if (slots && typeof slots === "object") {
    for (const slot of SAVE_SLOTS) {
      const record = normalizeRecord(slots[slot]);
      if (record) bank.slots[slot] = record;
    }
  }
  if (cleared && typeof cleared === "object") {
    for (const slot of SAVE_SLOTS) {
      const stamp = readTimestamp(cleared[slot]);
      if (stamp !== null) bank.cleared[slot] = stamp;
    }
  }
  return bank;
}

export function parseSaveBankJson(raw: string | null | undefined): SaveBank {
  if (!raw) return emptySaveBank();
  try {
    return normalizeSaveBank(JSON.parse(raw));
  } catch {
    return emptySaveBank();
  }
}

export function discardStaleDaily(bank: SaveBank, today: string, now = Date.now()): SaveBank {
  const daily = bank.slots.daily;
  if (!daily) return bank;
  if (daily.game.dailyDate === today) return bank;
  return clearSavedGame(bank, "daily", Math.max(now, daily.updatedAt));
}

export function getSavedGame(bank: SaveBank, slot: SaveSlot, today: string): GameState | null {
  const current = slot === "daily" ? discardStaleDaily(bank, today) : bank;
  const record = current.slots[slot];
  if (!record || record.game.status !== "playing") return null;
  if (slot === "daily" && record.game.dailyDate !== today) return null;
  if (slot !== "daily" && record.game.dailyDate) return null;
  if (slot !== "daily" && record.game.difficulty !== slot) return null;
  return record.game;
}

export function putSavedGame(bank: SaveBank, game: GameState, now = Date.now()): SaveBank {
  if (game.status !== "playing") return clearSavedGame(bank, slotForGame(game), now);
  const slot = slotForGame(game);
  const cleared = { ...bank.cleared };
  delete cleared[slot];
  return {
    slots: {
      ...bank.slots,
      [slot]: { updatedAt: now, game },
    },
    cleared,
  };
}

export function clearSavedGame(bank: SaveBank, slot: SaveSlot, now = Date.now()): SaveBank {
  const slots = { ...bank.slots };
  delete slots[slot];
  return {
    slots,
    cleared: {
      ...bank.cleared,
      [slot]: now,
    },
  };
}

function slotStamp(bank: SaveBank, slot: SaveSlot): number {
  return Math.max(bank.slots[slot]?.updatedAt ?? 0, bank.cleared[slot] ?? 0);
}

export function mergeSaveBanks(local: SaveBank, cloud: SaveBank): SaveBank {
  const left = normalizeSaveBank(local);
  const right = normalizeSaveBank(cloud);
  const merged = emptySaveBank();
  for (const slot of SAVE_SLOTS) {
    const leftStamp = slotStamp(left, slot);
    const rightStamp = slotStamp(right, slot);
    const winner = rightStamp > leftStamp ? right : left;
    const record = winner.slots[slot];
    const clearedAt = winner.cleared[slot];
    if (record && (clearedAt === undefined || record.updatedAt > clearedAt)) {
      merged.slots[slot] = record;
    }
    if (clearedAt !== undefined && (!record || clearedAt >= record.updatedAt)) {
      merged.cleared[slot] = clearedAt;
    }
  }
  return merged;
}

export function migrateLegacySave(bank: SaveBank, raw: string | null, now = Date.now()): SaveBank {
  if (!raw) return bank;
  const game = deserializeGame(raw);
  if (!game || game.status !== "playing") return bank;
  const slot = slotForGame(game);
  if (bank.slots[slot] || (bank.cleared[slot] ?? 0) > 0) return bank;
  return putSavedGame(bank, game, now);
}

export function serializeSaveBank(bank: SaveBank): string {
  const slots: Partial<Record<SaveSlot, { updatedAt: number; game: unknown }>> = {};
  for (const slot of SAVE_SLOTS) {
    const record = bank.slots[slot];
    if (!record) continue;
    slots[slot] = { updatedAt: record.updatedAt, game: JSON.parse(serializeGame(record.game)) };
  }
  return JSON.stringify({ slots, cleared: bank.cleared });
}

export function latestSavedGame(bank: SaveBank, today: string): GameState | null {
  let latest: SavedGameRecord | null = null;
  for (const slot of SAVE_SLOTS) {
    const game = getSavedGame(bank, slot, today);
    const record = bank.slots[slot];
    if (!game || !record) continue;
    if (!latest || record.updatedAt > latest.updatedAt) latest = record;
  }
  return latest?.game ?? null;
}
