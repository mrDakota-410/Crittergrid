import { STARTING_HINTS } from "./game";
import { mulberry32, type Difficulty } from "./sudoku";
import { formatElapsed } from "./timer";

export const BONUS_HINTS = STARTING_HINTS + 1;
export const PROGRESS_KEY = "animal-sudoku-progress-v1";

export interface Progress {
  dailyCompletedDates: string[];
  levelCompleted: Record<Difficulty, number>;
  bestTimes: Record<Difficulty, number | null>;
  dailyBestTime: number | null;
}

export function emptyProgress(): Progress {
  return {
    dailyCompletedDates: [],
    levelCompleted: { "very-easy": 0, easy: 0, medium: 0, hard: 0, expert: 0 },
    bestTimes: { "very-easy": null, easy: null, medium: null, hard: null, expert: null },
    dailyBestTime: null,
  };
}

export function formatBestTime(elapsedMs: number | null): string {
  if (elapsedMs === null || !Number.isFinite(elapsedMs) || elapsedMs < 0) return "—";
  return formatElapsed(elapsedMs);
}

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDailyLabel(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, (month ?? 1) - 1, day ?? 1);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function dailySeed(dateKey: string): number {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function dailyRandom(dateKey: string): () => number {
  return mulberry32(dailySeed(dateKey));
}

export function dailyCompletedCount(progress: Progress): number {
  return progress.dailyCompletedDates.length;
}

export function isDailyComplete(progress: Progress, dateKey: string): boolean {
  return progress.dailyCompletedDates.includes(dateKey);
}

export function hintsForDate(progress: Progress, dateKey: string): number {
  return isDailyComplete(progress, dateKey) ? BONUS_HINTS : STARTING_HINTS;
}

export function totalCompleted(progress: Progress): number {
  const levels = progress.levelCompleted;
  return (
    levels["very-easy"] + levels.easy + levels.medium + levels.hard + levels.expert + dailyCompletedCount(progress)
  );
}

export interface WinRecord {
  difficulty: Difficulty;
  dailyDate: string | null;
  today: string;
}

export function recordWin(progress: Progress, win: WinRecord): Progress {
  if (win.dailyDate) {
    if (win.dailyDate !== win.today || isDailyComplete(progress, win.dailyDate)) {
      return progress;
    }
    return {
      ...progress,
      dailyCompletedDates: progress.dailyCompletedDates.concat(win.dailyDate),
    };
  }

  return {
    ...progress,
    levelCompleted: {
      ...progress.levelCompleted,
      [win.difficulty]: progress.levelCompleted[win.difficulty] + 1,
    },
  };
}

function fasterBestTime(
  previous: number | null,
  elapsedMs: number,
): { time: number | null; isNewBest: boolean } {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) {
    return { time: previous, isNewBest: false };
  }
  const next = Math.floor(elapsedMs);
  if (previous !== null && next >= previous) {
    return { time: previous, isNewBest: false };
  }
  return { time: next, isNewBest: true };
}

export function recordBestTime(
  progress: Progress,
  difficulty: Difficulty,
  elapsedMs: number,
): { progress: Progress; isNewBest: boolean } {
  const result = fasterBestTime(progress.bestTimes[difficulty], elapsedMs);
  if (!result.isNewBest) return { progress, isNewBest: false };
  return {
    isNewBest: true,
    progress: {
      ...progress,
      bestTimes: {
        ...progress.bestTimes,
        [difficulty]: result.time,
      },
    },
  };
}

export function recordDailyBestTime(
  progress: Progress,
  elapsedMs: number,
): { progress: Progress; isNewBest: boolean } {
  const result = fasterBestTime(progress.dailyBestTime, elapsedMs);
  if (!result.isNewBest) return { progress, isNewBest: false };
  return {
    isNewBest: true,
    progress: {
      ...progress,
      dailyBestTime: result.time,
    },
  };
}

function fasterStoredTime(left: number | null, right: number | null): number | null {
  if (left === null) return right;
  if (right === null) return left;
  return Math.min(left, right);
}

export function parseProgressJson(raw: string | null | undefined): Progress {
  if (!raw) return emptyProgress();
  try {
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return emptyProgress();
  }
}

export function mergeProgress(local: Progress, cloud: Progress): Progress {
  const left = normalizeProgress(local);
  const right = normalizeProgress(cloud);
  const dates = [...new Set(left.dailyCompletedDates.concat(right.dailyCompletedDates))].sort();
  return {
    dailyCompletedDates: dates,
    levelCompleted: {
      "very-easy": Math.max(left.levelCompleted["very-easy"], right.levelCompleted["very-easy"]),
      easy: Math.max(left.levelCompleted.easy, right.levelCompleted.easy),
      medium: Math.max(left.levelCompleted.medium, right.levelCompleted.medium),
      hard: Math.max(left.levelCompleted.hard, right.levelCompleted.hard),
      expert: Math.max(left.levelCompleted.expert, right.levelCompleted.expert),
    },
    bestTimes: {
      "very-easy": fasterStoredTime(left.bestTimes["very-easy"], right.bestTimes["very-easy"]),
      easy: fasterStoredTime(left.bestTimes.easy, right.bestTimes.easy),
      medium: fasterStoredTime(left.bestTimes.medium, right.bestTimes.medium),
      hard: fasterStoredTime(left.bestTimes.hard, right.bestTimes.hard),
      expert: fasterStoredTime(left.bestTimes.expert, right.bestTimes.expert),
    },
    dailyBestTime: fasterStoredTime(left.dailyBestTime, right.dailyBestTime),
  };
}

export function normalizeProgress(value: unknown): Progress {
  const fallback = emptyProgress();
  if (!value || typeof value !== "object") return fallback;
  const raw = value as Partial<Progress>;
  const dates = Array.isArray(raw.dailyCompletedDates)
    ? [...new Set(raw.dailyCompletedDates.filter((date) => typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)))]
    : [];
  const levels = raw.levelCompleted ?? fallback.levelCompleted;
  const times = raw.bestTimes ?? fallback.bestTimes;
  const readCount = (difficulty: Difficulty): number => {
    const count = levels[difficulty];
    return typeof count === "number" && Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  };
  const readBest = (value: unknown): number | null =>
    typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;
  const dailyBest =
    readBest(raw.dailyBestTime) ??
    readBest((times as { daily?: unknown }).daily);
  return {
    dailyCompletedDates: dates,
    levelCompleted: {
      "very-easy": readCount("very-easy"),
      easy: readCount("easy"),
      medium: readCount("medium"),
      hard: readCount("hard"),
      expert: readCount("expert"),
    },
    bestTimes: {
      "very-easy": readBest(times["very-easy"]),
      easy: readBest(times.easy),
      medium: readBest(times.medium),
      hard: readBest(times.hard),
      expert: readBest(times.expert),
    },
    dailyBestTime: dailyBest,
  };
}
