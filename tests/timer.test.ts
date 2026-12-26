import { describe, expect, it } from "vitest";
import { retryPuzzle, startGame } from "../src/game";
import { mulberry32 } from "../src/sudoku";
import {
  clockForStatus,
  formatElapsed,
  pauseClock,
  readElapsed,
  resetClock,
  startClock,
} from "../src/timer";

describe("game timer", () => {
  it("formats elapsed time as MM:SS and H:MM:SS", () => {
    expect(formatElapsed(0)).toBe("00:00");
    expect(formatElapsed(999)).toBe("00:00");
    expect(formatElapsed(65_000)).toBe("01:05");
    expect(formatElapsed(3_599_000)).toBe("59:59");
    expect(formatElapsed(3_600_000)).toBe("1:00:00");
    expect(formatElapsed(3_661_000)).toBe("1:01:01");
  });

  it("starts at zero, advances while running, and freezes when paused", () => {
    let clock = resetClock();
    expect(readElapsed(clock, 1_000)).toBe(0);

    clock = startClock(1_000, 0);
    expect(readElapsed(clock, 1_000)).toBe(0);
    expect(readElapsed(clock, 4_500)).toBe(3_500);

    clock = pauseClock(clock, 4_500);
    expect(clock.runningSince).toBeNull();
    expect(readElapsed(clock, 9_000)).toBe(3_500);
  });

  it("keeps counting only while the puzzle is playing", () => {
    const playing = clockForStatus("playing", 2_000, 10_000);
    expect(readElapsed(playing, 12_500)).toBe(4_500);

    const won = clockForStatus("won", 4_500, 12_500);
    expect(won.runningSince).toBeNull();
    expect(readElapsed(won, 20_000)).toBe(4_500);

    const lost = clockForStatus("lost", 8_000, 20_000);
    expect(readElapsed(lost, 30_000)).toBe(8_000);
  });

  it("resets elapsed time on retry and on a new game", () => {
    const game = startGame("easy", mulberry32(4));
    expect(game.elapsedMs).toBe(0);
    const retried = retryPuzzle({ ...game, elapsedMs: 12_000, strikes: 1 });
    expect(retried.elapsedMs).toBe(0);
    expect(retried.status).toBe("playing");
    expect(startGame("hard", mulberry32(8)).elapsedMs).toBe(0);
  });
});
