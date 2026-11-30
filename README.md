# topo-type

[![CI](https://github.com/yyyk/topo-type/actions/workflows/ci.yml/badge.svg)](https://github.com/yyyk/topo-type/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Type filled with topographic contour lines: a terrain of Perlin noise lies
behind the text, and each letter shows the lines of equal height that run
through it, cut at its outline. Scrub through time and the terrain morphs, the
lines flowing with it. Export the result as SVG (to paste into Figma) or PNG.

**[Open the app](https://yyyk.github.io/topo-type/)**

## How it works

1. **Text**: the text is laid out with the chosen font and settings, and each
   glyph's outline has its overlaps removed.
2. **Terrain**: for each letter, fractal Perlin noise is sampled on a grid of
   **Sample step** px over the letter, starting at **Start time** along the
   noise's time axis. By default one heightmap lies across the whole text, so
   the contours flow from letter to letter. With **Per letter**, each letter
   has its own heightmap, starting from its own top-left corner, each a **Time
   step** later than the letter before. Heights are scaled by a fixed range
   rather than each heightmap's own, so a level is the same height everywhere
   and at every time.
3. **Contours**: marching squares traces the lines of equal height at
   **Levels** evenly spaced heights, placing each point between grid samples
   by their heights.
4. **Clip**: each line is cut where it crosses the letter's outline (holes
   included); loops wholly inside stay closed.
5. **Fit**: each piece is smoothed into cubic Béziers within **Fit error** px of
   its points ([vector-path-tools](https://www.npmjs.com/package/vector-path-tools)'
   `fit`).
6. **Lines**: drawn at their width, every Nth level thicker (an index line, as
   on a map), with the letter's outline over them if shown.

The terrain and lines are made in a worker, so the panel stays smooth: while
it's busy, only the newest settings are kept. The same seed and settings always
give the same result.

## What it does

The settings are in three tabs: Text, Terrain and Output.

- **Text**: any text over several lines, a built-in font (Jost, the default;
  Bricolage Grotesque, Roboto, Roboto Flex, Fraunces, Playfair Display, Oswald,
  Zen Kaku Gothic New, Outfit, Montserrat, Noto Sans) or your own (.ttf,
  .otf), size, line height, letter and word spacing, alignment and wrapping. **Type details** has the font's variable axes (Roboto Flex has 13)
  and its OpenType features.
- **Terrain**: the seed (with a button to shuffle it), Scale, Octaves,
  Persistence, Lacunarity and Start time; Per letter, with its Time step.
- **Contours**: Levels, Sample step and Fit error, with how many lines and
  Béziers they make.
- **Lines**: colour, width, and index lines (every Nth level, at their own
  width; 0 for none).
- **Outline**: the letters' outline over the lines, with its colour and width.
- **View**: the canvas colour; each letter's terrain as a heightmap, and the
  letters' outlines as thin lines, shown under and over the lines.
- **Canvas**: zoom and pan as in Figma: scroll or two-finger drag to pan, pinch
  or ⌘/Ctrl + scroll to zoom, Space + drag to pan; Shift+1 to fit, Shift+0 for
  100%, + and − to zoom.
- **Export**: SVG (a group per letter: its lines as stroked paths, and its
  outline) or PNG (1× or 2×), with or without the background: copy or
  download.
- **Documents**: undo and redo (⌘Z, ⇧⌘Z), save and open as .json (⌘S, ⌘O).

Lines end with butt caps at the outline, so a wide line crossing it at a slant
can reach past it by up to half its width.

## Development

Needs Node 20.19+ or 22.12+ (Vite 8's requirement).

```sh
npm install
npm run dev           # dev server
npm run build         # type-check and build into dist/
npm test              # Vitest, watching
npm run test:run      # Vitest, once
npm run lint          # oxlint
npm run format        # Prettier, write
npm run format:check  # Prettier, check only
```

VS Code formats on save with the recommended Prettier extension.

Built with React, TypeScript, Vite, Tailwind CSS and shadcn/ui (Base UI). The
geometry comes from two libraries: [text-shape](https://www.npmjs.com/package/text-shape)
(font loading and layout) and
[vector-path-tools](https://www.npmjs.com/package/vector-path-tools)
(boolean operations, point containment and curve fitting). The noise and the
contour tracing come from the experiments001 prototype.

## Deployment

Every push to `main` builds the app and deploys it to GitHub Pages
(`.github/workflows/pages.yml`); `BASE_PATH` sets the `/<repo>/` prefix. CI
(`.github/workflows/ci.yml`) checks formatting, lint, the tests and the build on
every push and pull request.

## License

[MIT](LICENSE). The fonts in `public/fonts` (Roboto, Roboto Flex, Fraunces,
Playfair Display, Bricolage Grotesque, Oswald, Zen Kaku Gothic New, Jost,
Outfit, Montserrat, Noto Sans) are under the SIL Open Font License, each with
its own `*-OFL.txt`.
