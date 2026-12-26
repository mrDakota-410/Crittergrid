import "./style.css";
import { ANIMALS, animalBalloonSvg, animalById, animalSvg } from "./animals";
import {
  animalCounts,
  deserializeGame,
  eraseCell,
  placeAnimal,
  retryPuzzle,
  selectCell,
  serializeGame,
  startGame,
  undo,
  useHint,
  createGame,
  type GameState,
} from "./game";
import { hapticCorrect, hapticHint, hapticWin, hapticWrong } from "./haptics";
import {
  PROGRESS_KEY,
  dailyCompletedCount,
  dailyRandom,
  emptyProgress,
  formatBestTime,
  formatDailyLabel,
  hintsForDate,
  isDailyComplete,
  localDateKey,
  mergeProgress,
  parseProgressJson,
  recordBestTime,
  recordDailyBestTime,
  recordWin,
  type Progress,
} from "./progress";
import { listenForCloudProgress, readCloudProgress, writeCloudProgress } from "./cloudBackup";
import { startConfetti, stopConfetti } from "./confetti";
import { generatePuzzle } from "./sudoku";
import { isMuted, playAnimal, playVictory, playWrong, setMuted, unlockAudio } from "./sounds";
import { clockForStatus, formatElapsed, pauseClock, readElapsed, resetClock, startClock, type GameClock } from "./timer";
import {
  DIFFICULTIES,
  DIFFICULTY_BLURB,
  DIFFICULTY_LABEL,
  boxOf,
  colOf,
  nextDifficulty,
  rowOf,
  specForGrid,
  type Difficulty,
} from "./sudoku";

const SAVE_KEY = "animal-sudoku-save-v1";

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("Missing #app");
const app: HTMLDivElement = root;

let game: GameState | null = loadGame();
let menuOpen = true;
let busy = false;
let clock: GameClock = game
  ? pauseClock(clockForStatus(game.status, game.elapsedMs, Date.now()), Date.now())
  : resetClock();
let progress: Progress = loadProgress();
let dailyRewardUnlocked = false;
let newBestTime = false;

function pauseForMenu(): void {
  if (game?.status === "playing") {
    clock = pauseClock(clock, Date.now());
    saveGame();
  }
}

function resumeFromMenu(): void {
  menuOpen = false;
  if (game?.status === "playing") {
    clock = startClock(Date.now(), currentElapsed());
  }
  render();
}

function loadProgress(): Progress {
  try {
    return parseProgressJson(localStorage.getItem(PROGRESS_KEY));
  } catch {
    return emptyProgress();
  }
}

function persistProgressLocally(): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

function saveProgress(): void {
  persistProgressLocally();
  void writeCloudProgress(JSON.stringify(progress));
}

function progressSignature(value: Progress): string {
  return JSON.stringify(value);
}

async function applyCloudProgress(raw: string | null): Promise<void> {
  try {
    const merged = mergeProgress(progress, parseProgressJson(raw));
    const changed = progressSignature(merged) !== progressSignature(progress);
    progress = merged;
    persistProgressLocally();
    await writeCloudProgress(progressSignature(progress));
    if (changed) render();
  } catch {
    // Keep local progress if iCloud merge fails.
  }
}

async function startCloudBackup(): Promise<void> {
  await listenForCloudProgress((value) => {
    void applyCloudProgress(value);
  });
  await applyCloudProgress(await readCloudProgress());
}

function todayKey(): string {
  return localDateKey();
}

function startingHints(): number {
  return hintsForDate(progress, todayKey());
}

function loadGame(): GameState | null {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return null;
  return deserializeGame(raw);
}

function currentElapsed(): number {
  return readElapsed(clock, Date.now());
}

function saveGame(): void {
  if (!game) {
    localStorage.removeItem(SAVE_KEY);
    return;
  }
  game = { ...game, elapsedMs: currentElapsed() };
  localStorage.setItem(SAVE_KEY, serializeGame(game));
}

function setGame(next: GameState | null, resetTimer = false): void {
  const previous = game;
  if (!next) {
    clock = resetClock();
    game = null;
  } else if (resetTimer) {
    clock = startClock(Date.now(), 0);
    game = { ...next, elapsedMs: 0 };
  } else {
    const elapsed = currentElapsed();
    game = { ...next, elapsedMs: elapsed };
    clock = next.status === "playing" ? startClock(Date.now(), elapsed) : pauseClock(startClock(Date.now(), elapsed), Date.now());
  }
  saveGame();
  if (next?.status === "won" && previous?.status !== "won") {
    const before = progress;
    const best = next.dailyDate
      ? recordDailyBestTime(progress, next.elapsedMs)
      : recordBestTime(progress, next.difficulty, next.elapsedMs);
    progress = recordWin(best.progress, {
      difficulty: next.difficulty,
      dailyDate: next.dailyDate,
      today: todayKey(),
    });
    newBestTime = best.isNewBest;
    dailyRewardUnlocked = progress.dailyCompletedDates !== before.dailyCompletedDates && Boolean(next.dailyDate);
    saveProgress();
    playVictory();
    hapticWin();
  } else if (next?.status !== "won") {
    dailyRewardUnlocked = false;
    newBestTime = false;
  }
  render();
}

function startDifficulty(difficulty: Difficulty): void {
  busy = true;
  menuOpen = false;
  stopConfetti();
  render();
  window.setTimeout(() => {
    setGame(startGame(difficulty, undefined, startingHints()), true);
    busy = false;
    render();
  }, 20);
}

function startDaily(): void {
  busy = true;
  menuOpen = false;
  stopConfetti();
  render();
  const dateKey = todayKey();
  window.setTimeout(() => {
    const puzzle = generatePuzzle("easy", dailyRandom(dateKey));
    setGame(createGame(puzzle, startingHints(), dateKey), true);
    busy = false;
    render();
  }, 20);
}

function boardSize(state: GameState): number {
  return specForGrid(state.board).size;
}

function cellClasses(state: GameState, index: number): string {
  const classes = ["cell"];
  if (state.puzzle[index]) classes.push("given");
  const selected = state.selected;
  const size = boardSize(state);
  if (selected !== null) {
    if (index === selected) classes.push("selected");
    else if (
      rowOf(index, size) === rowOf(selected, size) ||
      colOf(index, size) === colOf(selected, size) ||
      boxOf(index, size) === boxOf(selected, size)
    ) {
      classes.push("peer");
    }
    const selectedValue = state.board[selected];
    if (selectedValue && state.board[index] === selectedValue && index !== selected) {
      classes.push("same");
    }
  }
  if (state.board[index] && state.board[index] !== state.solution[index]) {
    classes.push("wrong");
  }
  if (state.lastWrongIndex === index) classes.push("flash");
  return classes.join(" ");
}

function renderBoard(state: GameState): string {
  const size = boardSize(state);
  return state.board
    .map((value, index) => {
      const animal = value ? animalSvg(value) : "";
      const label = value ? animalById(value)?.name ?? "Animal" : "Empty";
      const given = state.puzzle[index] ? "given" : "editable";
      return `<button type="button" class="${cellClasses(state, index)}" data-cell="${index}" aria-label="Row ${rowOf(index, size) + 1}, column ${colOf(index, size) + 1}, ${label}, ${given}">${animal}</button>`;
    })
    .join("");
}

function renderTray(state: GameState): string {
  const counts = animalCounts(state.board);
  const maxValue = specForGrid(state.board).maxValue;
  const animals = ANIMALS.filter((animal) => animal.id <= maxValue)
    .map((animal) => {
      const done = counts[animal.id] >= maxValue ? " done" : "";
      return `<button type="button" class="animal-btn${done}" data-animal="${animal.id}" aria-label="${animal.name}">${animalSvg(animal.id)}<span>${animal.name}</span></button>`;
    })
    .join("");
  return `${animals}<button type="button" class="erase-btn" data-erase aria-label="Erase cell"><span>Erase</span></button>`;
}

function renderStrikes(strikes: number): string {
  const pips = [0, 1, 2]
    .map((i) => `<span class="pip${i < strikes ? " on" : ""}"></span>`)
    .join("");
  return `<div class="strikes" aria-live="polite">Strikes ${strikes}/3 <span class="strike-pips">${pips}</span></div>`;
}

function renderBalloons(state: GameState): string {
  const animalCount = specForGrid(state.board).maxValue;
  const balloons = Array.from({ length: 12 }, (_, i) => {
    const animal = (i % animalCount) + 1;
    const left = 0 + ((i * 8) % 74);
    const delay = (i % 6) * 0.18;
    const duration = 4.4 + (i % 4) * 0.35;
    return `<div class="balloon" style="left:${left}%;animation-delay:${delay}s;animation-duration:${duration}s">${animalBalloonSvg(animal)}</div>`;
  }).join("");
  return `<div class="balloons" aria-hidden="true">${balloons}</div>`;
}

function renderMenu(state: GameState | null): string {
  if (!menuOpen) return "";
  const today = todayKey();
  const dailyDone = isDailyComplete(progress, today);
  const bonusActive = dailyDone;
  const dailyCurrent = state?.dailyDate === today ? " current" : "";
  const resume = state
    ? `<button type="button" class="ghost-btn" data-resume>Keep playing</button>`
    : "";
  const buttons = DIFFICULTIES.map((difficulty) => {
    const current = state && !state.dailyDate && state.difficulty === difficulty ? " current" : "";
    const title = difficulty === "very-easy" ? "Very Easy 6×6" : DIFFICULTY_LABEL[difficulty];
    return `<button type="button" class="diff-btn${current}" data-difficulty="${difficulty}"><strong>${title}</strong><span>${DIFFICULTY_BLURB[difficulty]}</span><span class="count"><span>Completed: ${progress.levelCompleted[difficulty]}</span><span>Best: ${formatBestTime(progress.bestTimes[difficulty])}</span></span></button>`;
  }).join("");
  const restartDisabled = state ? "" : " disabled";
  return `<div class="overlay" data-overlay>
    <div class="sheet" role="dialog" aria-labelledby="menu-title">
      <h2 id="menu-title">Crittergrid</h2>
      <p>Place every animal in its row, column, and box.</p>
      <div class="stats-strip">
        <span>${bonusActive ? "Daily bonus: +1 Hint today" : "Daily bonus: locked"}</span>
      </div>
      <button type="button" class="daily-btn${dailyCurrent}" data-daily>
        <strong>Daily Puzzle</strong>
        <span>${formatDailyLabel(today)} · Easy</span>
        <span>${dailyDone ? "+1 Hint active today" : "Reward: +1 Hint today"}</span>
        <span class="count"><span>Completed: ${dailyCompletedCount(progress)}</span><span>Best: ${formatBestTime(progress.dailyBestTime)}</span></span>
      </button>
      <h3 class="menu-heading">Levels</h3>
      <div class="diff-list">${buttons}</div>
      <h3 class="menu-heading">Actions</h3>
      <div class="sheet-actions">
        <button type="button" class="ghost-btn" data-menu-new ${state ? "" : "disabled"}>New Puzzle</button>
        <button type="button" class="ghost-btn" data-retry ${restartDisabled}>Restart Current Puzzle</button>
        <button type="button" class="ghost-btn" data-mute>Sound: ${isMuted() ? "Off" : "On"}</button>
        ${resume}
      </div>
    </div>
  </div>`;
}

function renderModal(state: GameState): string {
  if (state.status === "playing" || menuOpen) return "";
  if (state.status === "won") {
    const harder = nextDifficulty(state.difficulty);
    const harderBtn = harder
      ? `<button type="button" class="modal-btn" data-difficulty="${harder}">Try ${DIFFICULTY_LABEL[harder]}</button>`
      : "";
    return `${renderBalloons(state)}<div class="overlay overlay-win">
      <div class="modal modal-win" role="dialog" aria-labelledby="win-title">
        <h2 id="win-title">Puzzle complete</h2>
        <p>Every animal is in the right place.</p>
        <p>Time ${formatElapsed(state.elapsedMs)}</p>
        ${newBestTime ? `<p class="reward">New Best Time!</p>` : ""}
        ${
          state.dailyDate
            ? `<p class="reward">${
                dailyRewardUnlocked
                  ? "+1 Bonus Hint unlocked for today!"
                  : state.dailyDate === todayKey()
                    ? "Daily bonus already active: +1 Hint today"
                    : "Daily puzzle complete."
              }</p>`
            : ""
        }
        <div class="modal-actions">
          <button type="button" class="modal-btn primary" data-new>Play again</button>
          ${harderBtn}
          <button type="button" class="ghost-btn" data-open-menu>Change difficulty</button>
        </div>
      </div>
    </div>`;
  }
  return `<div class="overlay">
    <div class="modal" role="dialog" aria-labelledby="lose-title">
      <h2 id="lose-title">Three strikes</h2>
      <p>That was the third wrong animal. You can retry this puzzle or start a new one.</p>
      <div class="modal-actions">
        <button type="button" class="modal-btn primary" data-retry>Retry puzzle</button>
        <button type="button" class="modal-btn" data-new>New puzzle</button>
        <button type="button" class="ghost-btn" data-open-menu>Change difficulty</button>
      </div>
    </div>
  </div>`;
}

function render(): void {
  const state = game;
  const difficultyLabel = state
    ? state.dailyDate
      ? `Daily · ${formatDailyLabel(state.dailyDate)}`
      : DIFFICULTY_LABEL[state.difficulty]
    : "Animal Logic Puzzle";
  const hintDisabled = !state || state.status !== "playing" || state.hintsRemaining <= 0;
  app.innerHTML = `
    <header class="topbar">
      <div class="brand">
        <h1>Crittergrid</h1>
        <p>${difficultyLabel}</p>
      </div>
      <div class="top-actions">
        <button type="button" class="icon-btn mute-btn" data-mute aria-label="${isMuted() ? "Unmute sounds" : "Mute sounds"}">${isMuted() ? "Muted" : "Sound"}</button>
        <button type="button" class="menu-btn" data-open-menu>Menu</button>
      </div>
    </header>
    <div class="stage">
      ${
        state
          ? `<div class="status">
              <div class="hud-meta">
                ${renderStrikes(state.strikes)}
                <div class="timer" data-timer aria-label="Elapsed time ${formatElapsed(currentElapsed())}">${formatElapsed(currentElapsed())}</div>
              </div>
              <button type="button" class="action-btn hint-btn" data-hint ${hintDisabled ? "disabled" : ""}>Hint · ${state.hintsRemaining}</button>
              <button type="button" class="action-btn undo-btn" data-undo ${state.history.length === 0 || state.status !== "playing" ? "disabled" : ""}>Undo</button>
            </div>
            <div class="board-wrap">
              <div class="board size-${boardSize(state)}" role="grid" aria-label="Crittergrid board">${renderBoard(state)}</div>
            </div>
            <div class="tray${boardSize(state) === 6 ? " tray-6" : ""}">${renderTray(state)}</div>`
          : `<div class="board-wrap"><p>Pick a difficulty to start.</p></div>`
      }
      ${busy ? `<div class="busy">Making a puzzle…</div>` : ""}
    </div>
    ${renderMenu(state)}
    ${state ? renderModal(state) : ""}
  `;
  if (!busy && state?.status === "won" && !menuOpen) startConfetti();
  else stopConfetti();
}

function onClick(event: Event): void {
  unlockAudio();
  const target = event.target as HTMLElement | null;
  if (!target) return;
  const button = target.closest("button");
  if (!button) {
    if ((event.target as HTMLElement).matches("[data-overlay]") && game) {
      resumeFromMenu();
    }
    return;
  }

  if (button.hasAttribute("data-mute")) {
    setMuted(!isMuted());
    render();
    return;
  }
  if (button.hasAttribute("data-open-menu")) {
    pauseForMenu();
    menuOpen = true;
    render();
    return;
  }
  if (button.hasAttribute("data-resume")) {
    resumeFromMenu();
    return;
  }
  if (button.hasAttribute("data-daily")) {
    startDaily();
    return;
  }
  const difficulty = button.getAttribute("data-difficulty") as Difficulty | null;
  if (difficulty) {
    startDifficulty(difficulty);
    return;
  }
  if (!game || busy) return;

  if (button.hasAttribute("data-retry")) {
    menuOpen = false;
    setGame(retryPuzzle(game, startingHints()), true);
    return;
  }
  if (button.hasAttribute("data-menu-new")) {
    startDifficulty(game.dailyDate ? "easy" : game.difficulty);
    return;
  }
  if (button.hasAttribute("data-new")) {
    if (game.dailyDate) startDaily();
    else startDifficulty(game.difficulty);
    return;
  }
  if (button.hasAttribute("data-undo")) {
    setGame(undo(game));
    return;
  }
  if (button.hasAttribute("data-hint")) {
    const result = useHint(game);
    if (result.used && result.index !== null) {
      playAnimal(result.state.board[result.index]);
      hapticHint();
    }
    setGame(result.state);
    return;
  }
  if (button.hasAttribute("data-erase")) {
    setGame(eraseCell(game));
    return;
  }
  const cell = button.getAttribute("data-cell");
  if (cell !== null) {
    setGame(selectCell(game, Number(cell)));
    return;
  }
  const animal = button.getAttribute("data-animal");
  if (animal !== null) {
    const result = placeAnimal(game, Number(animal));
    if (result.placed) {
      if (result.strike) {
        playWrong();
        hapticWrong();
      } else {
        playAnimal(Number(animal));
        hapticCorrect();
      }
    }
    setGame(result.state);
  }
}

function onKey(event: KeyboardEvent): void {
  unlockAudio();
  if (!game || menuOpen || game.status !== "playing") return;
  if (event.key === "z" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    setGame(undo(game));
    return;
  }
  if (event.key === "h" || event.key === "H") {
    const result = useHint(game);
    if (result.used && result.index !== null) {
      playAnimal(result.state.board[result.index]);
      hapticHint();
    }
    setGame(result.state);
    return;
  }
  if (event.key === "Backspace" || event.key === "Delete" || event.key === "0") {
    event.preventDefault();
    setGame(eraseCell(game));
    return;
  }
  const animal = Number(event.key);
  if (animal >= 1 && animal <= specForGrid(game.board).maxValue) {
    const result = placeAnimal(game, animal);
    if (result.placed) {
      if (result.strike) {
        playWrong();
        hapticWrong();
      } else {
        playAnimal(animal);
        hapticCorrect();
      }
    }
    setGame(result.state);
    return;
  }
  if (game.selected === null) return;
  const size = boardSize(game);
  const row = rowOf(game.selected, size);
  const col = colOf(game.selected, size);
  let next = game.selected;
  if (event.key === "ArrowUp") next = ((row + size - 1) % size) * size + col;
  if (event.key === "ArrowDown") next = ((row + 1) % size) * size + col;
  if (event.key === "ArrowLeft") next = row * size + ((col + size - 1) % size);
  if (event.key === "ArrowRight") next = row * size + ((col + 1) % size);
  if (next !== game.selected) {
    event.preventDefault();
    setGame(selectCell(game, next));
  }
}

function unlockFromGesture(): void {
  unlockAudio();
}

app.addEventListener("click", onClick);
window.addEventListener("keydown", onKey);
window.addEventListener("pointerdown", unlockFromGesture);
window.addEventListener("touchstart", unlockFromGesture, { passive: true });
render();
void startCloudBackup();

window.setInterval(() => {
  if (!game || game.status !== "playing" || menuOpen) return;
  const node = app.querySelector("[data-timer]");
  if (!(node instanceof HTMLElement)) return;
  const label = formatElapsed(currentElapsed());
  node.textContent = label;
  node.setAttribute("aria-label", `Elapsed time ${label}`);
}, 250);

window.addEventListener("pagehide", () => {
  saveGame();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  });
}
