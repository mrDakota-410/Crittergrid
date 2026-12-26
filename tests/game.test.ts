import { describe, expect, it } from "vitest";
import {
  createGame,
  eraseCell,
  placeAnimal,
  retryPuzzle,
  selectCell,
  startGame,
  undo,
  useHint,
} from "../src/game";
import { generatePuzzle, mulberry32 } from "../src/sudoku";

function fresh() {
  return createGame(generatePuzzle("easy", mulberry32(7)));
}

function firstEmpty(game: ReturnType<typeof fresh>): number {
  return game.board.findIndex((value) => value === 0);
}

describe("game rules", () => {
  it("places a correct animal without a strike", () => {
    let game = fresh();
    const index = firstEmpty(game);
    game = selectCell(game, index);
    const result = placeAnimal(game, game.solution[index]);
    expect(result.strike).toBe(false);
    expect(result.state.strikes).toBe(0);
    expect(result.state.board[index]).toBe(game.solution[index]);
  });

  it("counts a wrong animal as a strike and shows it on the board", () => {
    let game = fresh();
    const index = firstEmpty(game);
    game = selectCell(game, index);
    const wrong = game.solution[index] === 1 ? 2 : 1;
    const result = placeAnimal(game, wrong);
    expect(result.strike).toBe(true);
    expect(result.state.strikes).toBe(1);
    expect(result.state.board[index]).toBe(wrong);
    expect(result.state.status).toBe("playing");
  });

  it("ends the game after three strikes", () => {
    let game = fresh();
    const empties = game.board
      .map((value, index) => (value === 0 ? index : -1))
      .filter((index) => index >= 0)
      .slice(0, 3);
    for (const index of empties) {
      game = selectCell(game, index);
      const wrong = game.solution[index] === 9 ? 8 : 9;
      game = placeAnimal(game, wrong).state;
    }
    expect(game.strikes).toBe(3);
    expect(game.status).toBe("lost");
  });

  it("undoes placements and erases", () => {
    let game = fresh();
    const index = firstEmpty(game);
    game = selectCell(game, index);
    game = placeAnimal(game, game.solution[index]).state;
    expect(game.board[index]).toBe(game.solution[index]);
    game = undo(game);
    expect(game.board[index]).toBe(0);

    game = selectCell(game, index);
    game = placeAnimal(game, game.solution[index]).state;
    game = eraseCell(game);
    expect(game.board[index]).toBe(0);
    game = undo(game);
    expect(game.board[index]).toBe(game.solution[index]);
  });

  it("does not change given cells", () => {
    let game = fresh();
    const given = game.puzzle.findIndex((value) => value !== 0);
    const original = game.board[given];
    game = selectCell(game, given);
    const result = placeAnimal(game, original === 1 ? 2 : 1);
    expect(result.placed).toBe(false);
    expect(result.state.board[given]).toBe(original);
  });

  it("wins when the board matches the solution", () => {
    let game = fresh();
    for (let i = 0; i < 81; i++) {
      if (game.puzzle[i]) continue;
      game = selectCell(game, i);
      game = placeAnimal(game, game.solution[i]).state;
    }
    expect(game.status).toBe("won");
    expect(game.strikes).toBe(0);
  });

  it("retries the same puzzle with a clean board", () => {
    let game = fresh();
    const snapshot = game.puzzle.slice();
    const index = firstEmpty(game);
    game = selectCell(game, index);
    const wrong = game.solution[index] === 1 ? 2 : 1;
    game = placeAnimal(game, wrong).state;
    game = retryPuzzle(game);
    expect(game.puzzle).toEqual(snapshot);
    expect(game.board).toEqual(snapshot);
    expect(game.strikes).toBe(0);
    expect(game.history).toEqual([]);
    expect(game.status).toBe("playing");
    expect(game.hintsRemaining).toBe(3);
  });

  it("starts each puzzle with 3 hints", () => {
    expect(fresh().hintsRemaining).toBe(3);
    expect(startGame("medium", mulberry32(3)).hintsRemaining).toBe(3);
  });

  it("reveals a random empty cell, even when another cell is selected", () => {
    let game = fresh();
    const empties = game.board
      .map((value, index) => (value === 0 ? index : -1))
      .filter((index) => index >= 0);
    expect(empties.length).toBeGreaterThan(2);
    const selected = empties[0];
    const chosen = empties[2];
    game = selectCell(game, selected);
    const result = useHint(game, () => 2 / empties.length);
    expect(result.used).toBe(true);
    expect(result.index).toBe(chosen);
    expect(result.index).not.toBe(selected);
    expect(result.state.selected).toBe(chosen);
    expect(result.state.board[chosen]).toBe(game.solution[chosen]);
    expect(result.state.board[selected]).toBe(0);
    expect(result.state.hintsRemaining).toBe(2);
    expect(result.state.strikes).toBe(0);
  });

  it("picks from the remaining empty cells when none is selected", () => {
    const game = { ...fresh(), selected: null };
    const empties = game.board
      .map((value, index) => (value === 0 ? index : -1))
      .filter((index) => index >= 0);
    const result = useHint(game, () => 0);
    expect(result.used).toBe(true);
    expect(result.index).toBe(empties[0]);
    expect(result.state.selected).toBe(empties[0]);
    expect(result.state.board[result.index!]).toBe(game.solution[result.index!]);
    expect(result.state.hintsRemaining).toBe(2);
  });

  it("wins when a hint fills the final empty cell", () => {
    const game = fresh();
    const empties = game.board
      .map((value, index) => (value === 0 ? index : -1))
      .filter((index) => index >= 0);
    const last = empties[empties.length - 1];
    const board = game.solution.slice();
    board[last] = 0;
    const nearlyDone = { ...game, board, selected: empties[0] };
    const result = useHint(nearlyDone, () => 0);
    expect(result.used).toBe(true);
    expect(result.index).toBe(last);
    expect(result.state.selected).toBe(last);
    expect(result.state.status).toBe("won");
    expect(result.state.board).toEqual(game.solution);
    expect(result.state.hintsRemaining).toBe(2);
  });

  it("does not use a hint when none remain", () => {
    let game = fresh();
    for (let i = 0; i < 3; i++) {
      game = useHint(game).state;
    }
    expect(game.hintsRemaining).toBe(0);
    const blocked = useHint(game);
    expect(blocked.used).toBe(false);
    expect(blocked.state.hintsRemaining).toBe(0);
    expect(blocked.state.board).toEqual(game.board);
  });

  it("resets hints on retry and on a new game", () => {
    let game = fresh();
    game = useHint(game).state;
    game = useHint(game).state;
    expect(game.hintsRemaining).toBe(1);
    game = retryPuzzle(game);
    expect(game.hintsRemaining).toBe(3);

    game = useHint(game).state;
    const next = startGame("easy", mulberry32(99));
    expect(next.hintsRemaining).toBe(3);
  });
});
