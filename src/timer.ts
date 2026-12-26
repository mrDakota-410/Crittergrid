export interface GameClock {
  elapsedMs: number;
  runningSince: number | null;
}

export function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  if (hours > 0) return `${hours}:${mm}:${ss}`;
  return `${mm}:${ss}`;
}

export function resetClock(): GameClock {
  return { elapsedMs: 0, runningSince: null };
}

export function startClock(now: number, elapsedMs = 0): GameClock {
  return { elapsedMs: Math.max(0, elapsedMs), runningSince: now };
}

export function readElapsed(clock: GameClock, now: number): number {
  if (clock.runningSince === null) return clock.elapsedMs;
  return clock.elapsedMs + Math.max(0, now - clock.runningSince);
}

export function pauseClock(clock: GameClock, now: number): GameClock {
  return { elapsedMs: readElapsed(clock, now), runningSince: null };
}

export function clockForStatus(status: "playing" | "won" | "lost", elapsedMs: number, now: number): GameClock {
  if (status === "playing") return startClock(now, elapsedMs);
  return { elapsedMs: Math.max(0, elapsedMs), runningSince: null };
}
