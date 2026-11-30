import { createNoise } from "./noise"
import { createRng, deriveSeed, RandomStream } from "@/lib/pipeline/random"

/** Heights on a grid, row by row, in 0…1 */
export interface Grid {
  /** columns */
  width: number
  /** rows */
  height: number
  data: Float32Array
}

/** Where a grid's points are, in document px: (x0 + i·step, y0 + j·step) */
export interface GridArea {
  x0: number
  y0: number
  step: number
  columns: number
  rows: number
}

export interface TerrainOptions {
  /** Where the noise's random values come from */
  seed: number
  /** px: the size of the terrain's largest features */
  scale: number
  /** layers of noise, each finer than the last */
  octaves: number
  /** each layer's height × this (0–1) */
  persistence: number
  /** each layer's detail × this (> 1) */
  lacunarity: number
  /**
   * Where the terrain starts along the noise's third axis: small changes
   * morph it
   */
  time: number
  /**
   * Each letter has its own heightmap, from its own top-left corner, each
   * `timeStep` later than the one before; off, one heightmap lies across the
   * whole text, at `time`
   */
  perLetter: boolean
  /** Per letter: how much later each letter's heightmap is than the last's */
  timeStep: number
}

// Layered noise divided by √(Σ amplitude²) stays within ±0.75 for ~99.9% of
// samples, for any octaves and persistence (measured in experiments001).
// Values beyond are clipped to 0 or 1.
const SPREAD = 0.75

/**
 * Fractal Perlin noise at the grid's points, at `time`, as heights in 0…1.
 * The noise is sampled at each point's document px minus `origin`: with the
 * origin at 0, grids that share points (letters side by side, at the same
 * time) get the same heights there; with each grid's own corner as its
 * origin, every grid starts the noise afresh. The range is fixed rather than
 * each grid's own min and max, so a level means the same height everywhere
 * and at every time.
 */
export function sampleTerrain(
  area: GridArea,
  terrain: TerrainOptions,
  time: number,
  origin: { x: number; y: number } = { x: 0, y: 0 },
): Grid {
  const { x0, y0, step, columns, rows } = area
  const octaves = Math.max(1, Math.min(8, Math.round(terrain.octaves)))
  const scale = Math.max(1, terrain.scale)
  const persistence = Math.max(0, Math.min(1, terrain.persistence))
  const lacunarity = Math.max(1, terrain.lacunarity)
  const noise = createNoise(terrain.seed)

  // Each octave shifted by its own random amount, so the octaves don't line
  // up at the origin. The noise repeats every 256 units: [0, 256) covers it.
  const rng = createRng(deriveSeed(terrain.seed, RandomStream.octaves))
  const offsets = Array.from({ length: octaves }, () => ({
    x: rng() * 256,
    y: rng() * 256,
  }))

  let sumOfSquares = 0
  for (let i = 0, a = 1; i < octaves; i++, a *= persistence)
    sumOfSquares += a * a
  const range = SPREAD * Math.sqrt(sumOfSquares) || 1

  const data = new Float32Array(columns * rows)
  for (let j = 0; j < rows; j++) {
    const y = (y0 + j * step - origin.y) / scale
    for (let i = 0; i < columns; i++) {
      const x = (x0 + i * step - origin.x) / scale
      let amplitude = 1
      let frequency = 1
      let value = 0
      for (let o = 0; o < octaves; o++) {
        // time scaled by frequency like x and y: a slice of 3D fractal noise
        const n =
          noise(
            x * frequency + offsets[o].x,
            y * frequency + offsets[o].y,
            time * frequency,
          ) *
            2 -
          1
        value += n * amplitude
        amplitude *= persistence
        frequency *= lacunarity
      }
      data[j * columns + i] = Math.min(1, Math.max(0, (value / range + 1) / 2))
    }
  }
  return { width: columns, height: rows, data }
}
