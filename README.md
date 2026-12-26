# CritterNine

A mobile-first Progressive Web App: an animal logic puzzle with no repeats in any row, column, or box.

## Play

- Pick Very Easy, Easy, Medium, Hard, or Expert.
- Tap a cell, then tap an animal.
- Undo steps back through your moves, including erases.
- A wrong animal is a strike. Three strikes ends the game.
- Each correct animal plays a short real recording. Sound credits are in `public/sounds/CREDITS.txt`.

Each row, column, and box must contain every animal once. Very Easy uses a 6×6 board with 2×3 boxes. The other levels use a 9×9 board with 3×3 boxes. Puzzles are generated with a unique solution.

## Develop

```bash
npm install
npm test
npm run dev
```

Add to the Home Screen from Safari (iPhone) or Chrome (Android) for a full-screen app.

## Production build

```bash
npm run build
```

The static site is written to `dist/`. That folder is ready for Cloudflare Pages or Cloudflare Workers Static Assets.

### Cloudflare Pages

- Build command: `npm run build`
- Build output directory: `dist`

### Cloudflare Workers Static Assets

```bash
npx wrangler deploy
```

`wrangler.jsonc` serves `dist/` as a single-page app.
