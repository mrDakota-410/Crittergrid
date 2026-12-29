import { generatePuzzle, mulberry32, type Difficulty, type Puzzle } from "./sudoku";

export const TRAIL_KEY = "critternine-trails-v1";
export const CAMP_COUNT = 100;
export const HINT_CAMP_INTERVAL = 10;

export interface CampRecord {
  stars: number;
  bestMs: number;
}

export interface TrailProgress {
  camps: Record<Difficulty, Record<string, CampRecord>>;
  awardedHints: Record<Difficulty, number[]>;
}

const DIFFICULTY_SEED: Record<Difficulty, number> = {
  "very-easy": 11,
  easy: 23,
  medium: 37,
  hard: 53,
  expert: 71,
};

export function emptyTrailProgress(): TrailProgress {
  return {
    camps: { "very-easy": {}, easy: {}, medium: {}, hard: {}, expert: {} },
    awardedHints: { "very-easy": [], easy: [], medium: [], hard: [], expert: [] },
  };
}

export function campSeed(difficulty: Difficulty, camp: number): number {
  const label = `critternine-trail:${difficulty}:${camp}`;
  let hash = 2166136261 ^ DIFFICULTY_SEED[difficulty];
  for (let i = 0; i < label.length; i++) {
    hash ^= label.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function generateCampPuzzle(difficulty: Difficulty, camp: number): Puzzle {
  return generatePuzzle(difficulty, mulberry32(campSeed(difficulty, camp)));
}

export function starsForStrikes(strikes: number): number {
  if (strikes <= 0) return 3;
  if (strikes === 1) return 2;
  if (strikes === 2) return 1;
  return 0;
}

export function isHintCamp(camp: number): boolean {
  return camp > 0 && camp % HINT_CAMP_INTERVAL === 0;
}

function readCamp(value: unknown): CampRecord | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<CampRecord>;
  const stars = typeof raw.stars === "number" && Number.isFinite(raw.stars) ? Math.floor(raw.stars) : 0;
  const bestMs = typeof raw.bestMs === "number" && Number.isFinite(raw.bestMs) ? Math.floor(raw.bestMs) : -1;
  if (stars < 1 || stars > 3 || bestMs < 0) return null;
  return { stars, bestMs };
}

export function normalizeTrailProgress(value: unknown): TrailProgress {
  const trail = emptyTrailProgress();
  if (!value || typeof value !== "object") return trail;
  const raw = value as Partial<TrailProgress>;
  for (const difficulty of Object.keys(trail.camps) as Difficulty[]) {
    const source = raw.camps?.[difficulty];
    if (source && typeof source === "object") {
      for (const [key, record] of Object.entries(source)) {
        const camp = Number(key);
        const parsed = readCamp(record);
        if (parsed && Number.isInteger(camp) && camp >= 1 && camp <= CAMP_COUNT) {
          trail.camps[difficulty][String(camp)] = parsed;
        }
      }
    }
    const hints = raw.awardedHints?.[difficulty];
    if (Array.isArray(hints)) {
      trail.awardedHints[difficulty] = [
        ...new Set(
          hints
            .map((camp) => (typeof camp === "number" ? Math.floor(camp) : Number.NaN))
            .filter((camp) => isHintCamp(camp) && camp <= CAMP_COUNT),
        ),
      ].sort((a, b) => a - b);
    }
  }
  return trail;
}

export function parseTrailJson(raw: string | null | undefined): TrailProgress {
  if (!raw) return emptyTrailProgress();
  try {
    return normalizeTrailProgress(JSON.parse(raw));
  } catch {
    return emptyTrailProgress();
  }
}

export function campRecord(trail: TrailProgress, difficulty: Difficulty, camp: number): CampRecord | null {
  return trail.camps[difficulty][String(camp)] ?? null;
}

export function isCampCleared(trail: TrailProgress, difficulty: Difficulty, camp: number): boolean {
  return campRecord(trail, difficulty, camp) !== null;
}

export function isCampUnlocked(trail: TrailProgress, difficulty: Difficulty, camp: number): boolean {
  if (!Number.isInteger(camp) || camp < 1 || camp > CAMP_COUNT) return false;
  if (camp === 1) return true;
  return isCampCleared(trail, difficulty, camp - 1);
}

export function clearedCampCount(trail: TrailProgress, difficulty: Difficulty): number {
  return Object.keys(trail.camps[difficulty]).length;
}

export function nextCamp(trail: TrailProgress, difficulty: Difficulty): number {
  for (let camp = 1; camp <= CAMP_COUNT; camp++) {
    if (!isCampCleared(trail, difficulty, camp)) return camp;
  }
  return CAMP_COUNT;
}

export function trailBestTime(trail: TrailProgress, difficulty: Difficulty): number | null {
  let best: number | null = null;
  for (const record of Object.values(trail.camps[difficulty])) {
    if (best === null || record.bestMs < best) best = record.bestMs;
  }
  return best;
}

export function trailHintBonus(trail: TrailProgress, difficulty: Difficulty): number {
  return trail.awardedHints[difficulty].length;
}

export function recordCampClear(
  trail: TrailProgress,
  difficulty: Difficulty,
  camp: number,
  stars: number,
  elapsedMs: number,
): { trail: TrailProgress; awardedHint: boolean; firstClear: boolean } {
  const current = normalizeTrailProgress(trail);
  if (!isCampUnlocked(current, difficulty, camp) || stars < 1) {
    return { trail: current, awardedHint: false, firstClear: false };
  }
  const previous = campRecord(current, difficulty, camp);
  const bestMs = Math.max(0, Math.floor(elapsedMs));
  current.camps[difficulty][String(camp)] = {
    stars: Math.max(previous?.stars ?? 0, stars),
    bestMs: previous ? Math.min(previous.bestMs, bestMs) : bestMs,
  };
  let awardedHint = false;
  if (isHintCamp(camp) && !current.awardedHints[difficulty].includes(camp)) {
    current.awardedHints[difficulty] = current.awardedHints[difficulty].concat(camp).sort((a, b) => a - b);
    awardedHint = true;
  }
  return { trail: current, awardedHint, firstClear: previous === null };
}

function mergeCamp(left: CampRecord | undefined, right: CampRecord | undefined): CampRecord | undefined {
  if (!left) return right;
  if (!right) return left;
  return {
    stars: Math.max(left.stars, right.stars),
    bestMs: Math.min(left.bestMs, right.bestMs),
  };
}

export function mergeTrailProgress(local: TrailProgress, cloud: TrailProgress): TrailProgress {
  const left = normalizeTrailProgress(local);
  const right = normalizeTrailProgress(cloud);
  const merged = emptyTrailProgress();
  for (const difficulty of Object.keys(merged.camps) as Difficulty[]) {
    const keys = new Set([...Object.keys(left.camps[difficulty]), ...Object.keys(right.camps[difficulty])]);
    for (const key of keys) {
      const record = mergeCamp(left.camps[difficulty][key], right.camps[difficulty][key]);
      if (record) merged.camps[difficulty][key] = record;
    }
    merged.awardedHints[difficulty] = [
      ...new Set(left.awardedHints[difficulty].concat(right.awardedHints[difficulty])),
    ].sort((a, b) => a - b);
  }
  return merged;
}
