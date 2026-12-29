import "./style.css";
import { ANIMALS, animalBalloonSvg, animalById, animalSvg } from "./animals";
import {
  animalCounts,
  eraseCell,
  placeAnimal,
  retryPuzzle,
  selectCell,
  undo,
  useHint,
  createGame,
  type GameState,
} from "./game";
import {
  LEGACY_SAVE_KEY,
  SAVES_KEY,
  clearSavedGame,
  discardStaleDaily,
  emptySaveBank,
  getSavedGame,
  latestSavedGame,
  mergeSaveBanks,
  migrateLegacySave,
  normalizeSaveBank,
  parseSaveBankJson,
  putSavedGame,
  serializeSaveBank,
  slotForDifficulty,
  slotForGame,
  type SaveBank,
  type SaveSlot,
} from "./savedGames";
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
import {
  CAMP_COUNT,
  TRAIL_KEY,
  campRecord,
  clearedCampCount,
  emptyTrailProgress,
  generateCampPuzzle,
  isCampUnlocked,
  isHintCamp,
  mergeTrailProgress,
  nextCamp,
  parseTrailJson,
  recordCampClear,
  starsForStrikes,
  trailBestTime,
  trailHintBonus,
  type TrailProgress,
} from "./trails";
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

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("Missing #app");
const app: HTMLDivElement = root;

let progress: Progress = loadProgress();
let saves: SaveBank = loadSaveBank();
let trails: TrailProgress = loadTrails();
let game: GameState | null = latestSavedGame(saves, localDateKey());
let menuOpen = true;
let trailView: Difficulty | null = null;
let trailCelebration = false;
let lastCampStars = 0;
let lastHintAward = false;
let busy = false;
let clock: GameClock = game
  ? pauseClock(clockForStatus(game.status, game.elapsedMs, Date.now()), Date.now())
  : resetClock();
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
    clock = startClock(Date.now(), game.elapsedMs);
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

function loadTrails(): TrailProgress {
  try {
    return parseTrailJson(localStorage.getItem(TRAIL_KEY));
  } catch {
    return emptyTrailProgress();
  }
}

function persistTrailsLocally(): void {
  localStorage.setItem(TRAIL_KEY, JSON.stringify(trails));
}

function persistProgressLocally(): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

function persistSavesLocally(): void {
  localStorage.setItem(SAVES_KEY, serializeSaveBank(saves));
}

function cloudSnapshot(): string {
  return JSON.stringify({
    ...progress,
    savedGames: JSON.parse(serializeSaveBank(saves)).slots,
    clearedSlots: saves.cleared,
    trails,
  });
}

function saveProgress(): void {
  persistProgressLocally();
  persistSavesLocally();
  persistTrailsLocally();
  void writeCloudProgress(cloudSnapshot());
}

function progressSignature(value: Progress): string {
  return JSON.stringify(value);
}

function parseCloudState(raw: string | null): { progress: Progress; saves: SaveBank; trails: TrailProgress } {
  if (!raw) return { progress: emptyProgress(), saves: emptySaveBank(), trails: emptyTrailProgress() };
  try {
    const parsed = JSON.parse(raw) as { trails?: unknown };
    return {
      progress: parseProgressJson(raw),
      saves: normalizeSaveBank(parsed),
      trails: parseTrailJson(JSON.stringify(parsed.trails ?? null)),
    };
  } catch {
    return { progress: emptyProgress(), saves: emptySaveBank(), trails: emptyTrailProgress() };
  }
}

async function applyCloudProgress(raw: string | null): Promise<void> {
  try {
    const cloud = parseCloudState(raw);
    const mergedProgress = mergeProgress(progress, cloud.progress);
    const mergedSaves = discardStaleDaily(mergeSaveBanks(saves, cloud.saves), todayKey());
    const mergedTrails = mergeTrailProgress(trails, cloud.trails);
    const changed =
      progressSignature(mergedProgress) !== progressSignature(progress) ||
      serializeSaveBank(mergedSaves) !== serializeSaveBank(saves) ||
      JSON.stringify(mergedTrails) !== JSON.stringify(trails);
    progress = mergedProgress;
    saves = mergedSaves;
    trails = mergedTrails;
    persistProgressLocally();
    persistSavesLocally();
    persistTrailsLocally();
    if (menuOpen) {
      game = latestSavedGame(saves, todayKey());
      clock = game
        ? pauseClock(clockForStatus(game.status, game.elapsedMs, Date.now()), Date.now())
        : resetClock();
    }
    await writeCloudProgress(cloudSnapshot());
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

function startingHints(difficulty?: Difficulty): number {
  if (difficulty) return 3 + trailHintBonus(trails, difficulty);
  return hintsForDate(progress, todayKey());
}

function loadSaveBank(): SaveBank {
  try {
    const today = localDateKey();
    let bank = discardStaleDaily(parseSaveBankJson(localStorage.getItem(SAVES_KEY)), today);
    bank = migrateLegacySave(bank, localStorage.getItem(LEGACY_SAVE_KEY));
    localStorage.setItem(SAVES_KEY, serializeSaveBank(bank));
    return bank;
  } catch {
    return emptySaveBank();
  }
}

function currentElapsed(): number {
  return readElapsed(clock, Date.now());
}

function persistCurrentSlot(): void {
  if (!game) return;
  const slot = slotForGame(game);
  if (game.status === "playing") {
    game = { ...game, elapsedMs: currentElapsed() };
    saves = putSavedGame(saves, game);
  } else {
    saves = clearSavedGame(saves, slot);
  }
  persistSavesLocally();
}

function saveGame(): void {
  persistCurrentSlot();
  persistProgressLocally();
  void writeCloudProgress(cloudSnapshot());
}

function pauseClockIfPlaying(): void {
  if (game?.status === "playing") {
    clock = pauseClock(clock, Date.now());
  }
}

function resumeSavedGame(saved: GameState): void {
  game = { ...saved, elapsedMs: saved.elapsedMs };
  clock = pauseClock(clockForStatus("playing", saved.elapsedMs, Date.now()), Date.now());
  menuOpen = false;
  busy = false;
  stopConfetti();
  clock = startClock(Date.now(), saved.elapsedMs);
  render();
}

function hasSave(slot: SaveSlot): boolean {
  return getSavedGame(saves, slot, todayKey()) !== null;
}

function inProgressBadge(slot: SaveSlot): string {
  return hasSave(slot) ? `<span class="in-progress">In progress</span>` : "";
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
  if (next?.status === "lost" && previous?.status !== "lost") {
    saves = clearSavedGame(saves, slotForGame(next));
    persistSavesLocally();
    void writeCloudProgress(cloudSnapshot());
  }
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
    if (next.camp) {
      const clear = recordCampClear(trails, next.difficulty, next.camp, starsForStrikes(next.strikes), next.elapsedMs);
      trails = clear.trail;
      lastCampStars = starsForStrikes(next.strikes);
      lastHintAward = clear.awardedHint;
      trailCelebration = next.camp === CAMP_COUNT;
    } else {
      lastCampStars = 0;
      lastHintAward = false;
      trailCelebration = false;
    }
    saves = clearSavedGame(saves, slotForGame(next));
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

function startCamp(difficulty: Difficulty, camp: number): void {
  if (!isCampUnlocked(trails, difficulty, camp)) return;
  pauseClockIfPlaying();
  persistCurrentSlot();
  const saved = getSavedGame(saves, slotForDifficulty(difficulty), todayKey());
  if (saved?.camp === camp) {
    trailView = null;
    resumeSavedGame(saved);
    return;
  }
  saves = clearSavedGame(saves, slotForDifficulty(difficulty));
  persistSavesLocally();
  busy = true;
  menuOpen = false;
  trailView = null;
  trailCelebration = false;
  stopConfetti();
  render();
  window.setTimeout(() => {
    const puzzle = generateCampPuzzle(difficulty, camp);
    setGame(createGame(puzzle, startingHints(difficulty), null, camp), true);
    busy = false;
    render();
  }, 20);
}

function startDifficulty(difficulty: Difficulty): void {
  startCamp(difficulty, nextCamp(trails, difficulty));
}

function openTrail(difficulty: Difficulty): void {
  pauseClockIfPlaying();
  persistCurrentSlot();
  menuOpen = false;
  trailView = difficulty;
  trailCelebration = false;
  stopConfetti();
  render();
}

function startDaily(): void {
  pauseClockIfPlaying();
  persistCurrentSlot();
  saves = clearSavedGame(saves, "daily");
  persistSavesLocally();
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

function openDifficulty(difficulty: Difficulty): void {
  openTrail(difficulty);
}

function openDaily(): void {
  pauseClockIfPlaying();
  persistCurrentSlot();
  saves = discardStaleDaily(saves, todayKey());
  const saved = getSavedGame(saves, "daily", todayKey());
  if (saved) {
    resumeSavedGame(saved);
    return;
  }
  startDaily();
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
    return `<button type="button" class="diff-btn${current}" data-open-difficulty="${difficulty}"><div class="level-head"><strong>${title}</strong>${inProgressBadge(difficulty)}</div><span>${DIFFICULTY_BLURB[difficulty]}</span><span class="count"><span>Camps: ${clearedCampCount(trails, difficulty)} / ${CAMP_COUNT}</span><span>Best: ${formatBestTime(trailBestTime(trails, difficulty) ?? progress.bestTimes[difficulty])}</span></span></button>`;
  }).join("");
  const restartDisabled = state ? "" : " disabled";
  return `<div class="overlay" data-overlay>
    <div class="sheet" role="dialog" aria-labelledby="menu-title">
      <h2 id="menu-title">CritterNine</h2>
      <p>Place every animal in its row, column, and box.</p>
      <div class="stats-strip">
        <span>${bonusActive ? "Daily bonus: +1 Hint today" : "Daily bonus: locked"}</span>
      </div>
      <button type="button" class="daily-btn${dailyCurrent}" data-open-daily>
        <div class="level-head"><strong>Daily Puzzle</strong>${inProgressBadge("daily")}</div>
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
    const campWin = Boolean(state.camp) && !state.dailyDate;
    const next = campWin && state.camp && state.camp < CAMP_COUNT ? state.camp + 1 : null;
    const harder = nextDifficulty(state.difficulty);
    const harderBtn = !campWin && harder
      ? `<button type="button" class="modal-btn" data-difficulty="${harder}">Try ${DIFFICULTY_LABEL[harder]}</button>`
      : "";
    const title = trailCelebration ? "Trail complete" : campWin ? `Camp ${state.camp} cleared` : "Puzzle complete";
    return `${renderBalloons(state)}<div class="overlay overlay-win">
      <div class="modal modal-win" role="dialog" aria-labelledby="win-title">
        <h2 id="win-title">${title}</h2>
        <p>${trailCelebration ? "Every camp on this trail is cleared." : "Every animal is in the right place."}</p>
        ${campWin ? `<p class="camp-stars" aria-label="${lastCampStars} stars">${"★".repeat(lastCampStars)}${"☆".repeat(3 - lastCampStars)}</p>` : ""}
        <p>Time ${formatElapsed(state.elapsedMs)}</p>
        ${newBestTime ? `<p class="reward">New Best Time!</p>` : ""}
        ${lastHintAward ? `<p class="reward">+1 Hint awarded for this trail!</p>` : ""}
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
          ${next ? `<button type="button" class="modal-btn primary" data-camp="${next}">Next camp</button>` : ""}
          <button type="button" class="modal-btn${next ? "" : " primary"}" data-new>Play again</button>
          ${campWin ? `<button type="button" class="ghost-btn" data-open-trail>Back to trail</button>` : ""}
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

function starText(stars: number): string {
  return `${"★".repeat(stars)}${"☆".repeat(Math.max(0, 3 - stars))}`;
}

function trailTitle(difficulty: Difficulty): string {
  return difficulty === "very-easy" ? "Very Easy Trail" : `${DIFFICULTY_LABEL[difficulty]} Trail`;
}

function renderTrail(difficulty: Difficulty): string {
  const cleared = clearedCampCount(trails, difficulty);
  const playCamp = nextCamp(trails, difficulty);
  const tabs = DIFFICULTIES.map((item) => {
    const label = item === "very-easy" ? "6×6" : DIFFICULTY_LABEL[item];
    return `<button type="button" class="trail-tab${item === difficulty ? " current" : ""}" data-open-difficulty="${item}">${label}</button>`;
  }).join("");
  const camps = Array.from({ length: CAMP_COUNT }, (_, index) => {
    const camp = index + 1;
    const record = campRecord(trails, difficulty, camp);
    const unlocked = isCampUnlocked(trails, difficulty, camp);
    const reward = isHintCamp(camp);
    const classes = ["camp"];
    if (record) classes.push("cleared");
    else if (unlocked && camp === playCamp) classes.push("play");
    else classes.push("locked");
    if (reward) classes.push("reward");
    const animalCount = difficulty === "very-easy" ? 6 : 9;
    const animal = record ? animalSvg(((camp - 1) % animalCount) + 1) : "";
    const detail = record
      ? `<span class="camp-stars">${starText(record.stars)}</span>`
      : unlocked && camp === playCamp
        ? `<span class="camp-play">Play</span>`
        : `<span class="camp-locked">Locked</span>`;
    const hint = reward ? `<span class="camp-hint">+1 Hint</span>` : "";
    return `<button type="button" class="${classes.join(" ")}" data-camp="${camp}" ${unlocked ? "" : "disabled"} aria-label="Camp ${camp}${record ? `, ${record.stars} stars` : unlocked ? ", play" : ", locked"}">${animal}<strong>${camp}</strong>${detail}${hint}</button>`;
  }).join("");
  return `<section class="trail" aria-label="${trailTitle(difficulty)}">
    <h2>${trailTitle(difficulty)}</h2>
    <p>${DIFFICULTY_BLURB[difficulty]} Clear a camp to open the next.</p>
    <div class="trail-stats">
      <span>Camps cleared: ${cleared} / ${CAMP_COUNT}</span>
      <span>Best: ${formatBestTime(trailBestTime(trails, difficulty))}</span>
    </div>
    <div class="trail-bar" aria-hidden="true"><span style="width:${(cleared / CAMP_COUNT) * 100}%"></span></div>
    <div class="trail-tabs">${tabs}</div>
    <div class="camp-grid">${camps}</div>
  </section>`;
}

function render(): void {
  const state = trailView ? null : game;
  const difficultyLabel = trailView
    ? trailTitle(trailView)
    : state
      ? state.dailyDate
        ? `Daily · ${formatDailyLabel(state.dailyDate)}`
        : `${DIFFICULTY_LABEL[state.difficulty]}${state.camp ? ` · Camp ${state.camp}` : ""}`
      : "Animal Logic Puzzle";
  const hintDisabled = !state || state.status !== "playing" || state.hintsRemaining <= 0;
  app.innerHTML = `
    <header class="topbar">
      <div class="brand">
        <h1>CritterNine</h1>
        <p>${difficultyLabel}</p>
      </div>
      <div class="top-actions">
        <button type="button" class="icon-btn mute-btn" data-mute aria-label="${isMuted() ? "Unmute sounds" : "Mute sounds"}">${isMuted() ? "Muted" : "Sound"}</button>
        ${
          trailView
            ? `<button type="button" class="menu-btn" data-close-trail>Back</button>`
            : `<button type="button" class="menu-btn" data-open-menu>Menu</button>`
        }
      </div>
    </header>
    <div class="stage">
      ${
        trailView
          ? renderTrail(trailView)
          : state
          ? `<div class="status">
              <div class="hud-meta">
                ${renderStrikes(state.strikes)}
                <div class="timer" data-timer aria-label="Elapsed time ${formatElapsed(currentElapsed())}">${formatElapsed(currentElapsed())}</div>
              </div>
              <button type="button" class="action-btn hint-btn" data-hint ${hintDisabled ? "disabled" : ""}>Hint · ${state.hintsRemaining}</button>
              <button type="button" class="action-btn undo-btn" data-undo ${state.history.length === 0 || state.status !== "playing" ? "disabled" : ""}>Undo</button>
            </div>
            <div class="board-wrap">
              <div class="board size-${boardSize(state)}" role="grid" aria-label="CritterNine board">${renderBoard(state)}</div>
            </div>
            <div class="tray${boardSize(state) === 6 ? " tray-6" : ""}">${renderTray(state)}</div>`
          : `<div class="board-wrap"><p>Pick a difficulty to start.</p></div>`
      }
      ${busy ? `<div class="busy">Making a puzzle…</div>` : ""}
    </div>
    ${menuOpen ? renderMenu(game) : ""}
    ${!trailView && state ? renderModal(state) : ""}
  `;
  if (!busy && ((state?.status === "won" && !menuOpen) || trailCelebration)) startConfetti();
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
  if (button.hasAttribute("data-close-trail")) {
    trailView = null;
    trailCelebration = false;
    menuOpen = true;
    stopConfetti();
    render();
    return;
  }
  if (button.hasAttribute("data-open-trail") && game && !game.dailyDate) {
    openTrail(game.difficulty);
    return;
  }
  if (button.hasAttribute("data-open-menu")) {
    pauseForMenu();
    trailView = null;
    menuOpen = true;
    render();
    return;
  }
  const campAttr = button.getAttribute("data-camp");
  if (campAttr && (trailView || game?.difficulty)) {
    const difficulty = trailView ?? game!.difficulty;
    startCamp(difficulty, Number(campAttr));
    return;
  }
  if (button.hasAttribute("data-resume")) {
    resumeFromMenu();
    return;
  }
  if (button.hasAttribute("data-open-daily")) {
    openDaily();
    return;
  }
  const openDifficultyId = button.getAttribute("data-open-difficulty") as Difficulty | null;
  if (openDifficultyId) {
    openDifficulty(openDifficultyId);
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
    setGame(retryPuzzle(game, game.dailyDate ? startingHints() : startingHints(game.difficulty)), true);
    return;
  }
  if (button.hasAttribute("data-menu-new")) {
    if (game.dailyDate) startDaily();
    else if (game.camp) startCamp(game.difficulty, game.camp);
    else startDifficulty(game.difficulty);
    return;
  }
  if (button.hasAttribute("data-new")) {
    if (game.dailyDate) startDaily();
    else if (game.camp) startCamp(game.difficulty, game.camp);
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
function applyDebugState(): void {
  const params = new URLSearchParams(window.location.search);
  const debug = params.get("debug");
  if (!debug) return;
  const difficulty = (params.get("difficulty") as Difficulty | null) ?? "easy";
  if (!["very-easy", "easy", "medium", "hard", "expert"].includes(difficulty)) return;
  menuOpen = false;
  trailCelebration = false;
  if (debug === "trail" || debug === "reward") {
    const cleared = debug === "reward" ? 9 : Math.max(0, Math.min(CAMP_COUNT, Number(params.get("cleared") ?? "3")));
    let next = emptyTrailProgress();
    for (let camp = 1; camp <= cleared; camp++) {
      next = recordCampClear(next, difficulty, camp, camp === 2 ? 2 : 3, 60_000 + camp * 1000).trail;
    }
    trails = next;
    trailView = difficulty;
    game = null;
    return;
  }
  if (debug === "play") {
    const camp = Math.max(1, Number(params.get("camp") ?? "4"));
    let next = emptyTrailProgress();
    for (let index = 1; index < camp; index++) {
      next = recordCampClear(next, difficulty, index, 3, 50_000).trail;
    }
    trails = next;
    const puzzle = generateCampPuzzle(difficulty, camp);
    game = createGame(puzzle, startingHints(difficulty), null, camp);
    trailView = null;
    clock = startClock(Date.now(), 0);
    return;
  }
  if (debug === "complete") {
    let next = emptyTrailProgress();
    for (let camp = 1; camp <= CAMP_COUNT; camp++) {
      next = recordCampClear(next, difficulty, camp, 3, 45_000).trail;
    }
    trails = next;
    const puzzle = generateCampPuzzle(difficulty, CAMP_COUNT);
    game = { ...createGame(puzzle, startingHints(difficulty), null, CAMP_COUNT), status: "won", board: puzzle.solution.slice(), elapsedMs: 45_000 };
    trailView = null;
    trailCelebration = true;
    lastCampStars = 3;
    clock = pauseClock(clockForStatus("won", 45_000, Date.now()), Date.now());
  }
}

applyDebugState();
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

function persistOnHide(): void {
  pauseClockIfPlaying();
  saveGame();
}

window.addEventListener("pagehide", persistOnHide);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    persistOnHide();
    return;
  }
  if (!menuOpen && game?.status === "playing") {
    clock = startClock(Date.now(), game.elapsedMs);
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  });
}
