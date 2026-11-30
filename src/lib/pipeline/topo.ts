import { bounds, fit, type PathCommand } from "vector-path-tools"
import {
  sampleTerrain,
  type GridArea,
  type TerrainOptions,
} from "@/lib/terrain/heightmap"
import { contourLevels, traceContours } from "@/lib/terrain/contours"
import { clipLine } from "./clip"
import type { GlyphOutline } from "./glyphs"

export interface ContourOptions {
  /** How many heights to draw a line at, evenly between the lowest and highest */
  levels: number
  /** px between the terrain's sample points: smaller gives finer lines */
  sampleStep: number
  /** px: how far the smooth lines may be from the traced points */
  fitError: number
}

export const MAX_LEVELS = 60
export const MIN_SAMPLE_STEP = 1
export const MIN_FIT_ERROR = 0.05
/** The most sample points a letter's terrain gets: larger steps beyond it */
const MAX_GRID_POINTS = 2_000_000

/** A contour line inside a letter */
export interface TopoLine {
  commands: PathCommand[]
  /** Its level's index, 0 for the lowest */
  level: number
}

/** A letter's terrain: its grid area and heights, for the Heightmap view */
export interface TopoGrid extends GridArea {
  data: Float32Array
}

/** A letter filled with contour lines */
export interface TopoGlyph {
  /** The glyph's index (GlyphOutline.index) */
  glyph: number
  lines: TopoLine[]
  grid: TopoGrid | null
}

const clamp = (v: number, min: number, max = Infinity) =>
  Math.min(Math.max(v, min), max)

/**
 * The grid a letter's terrain is sampled on: its bounds and one step more on
 * each side (so every contour closes, or leaves the grid outside the letter),
 * on points that are whole multiples of the step, so letters side by side
 * share theirs. Null for a glyph that draws nothing.
 */
export function glyphGrid(
  glyph: GlyphOutline,
  sampleStep: number,
): GridArea | null {
  const b = bounds(glyph.commands)
  if (!b) {
    return null
  }
  let step = clamp(sampleStep, MIN_SAMPLE_STEP)
  const area = (s: number) =>
    ((b.maxX - b.minX) / s + 3) * ((b.maxY - b.minY) / s + 3)
  if (area(step) > MAX_GRID_POINTS) {
    step *= Math.sqrt(area(step) / MAX_GRID_POINTS)
  }
  // the first and last grid point each way, a step beyond the bounds
  const i0 = Math.floor(b.minX / step) - 1
  const i1 = Math.ceil(b.maxX / step) + 1
  const j0 = Math.floor(b.minY / step) - 1
  const j1 = Math.ceil(b.maxY / step) + 1
  return {
    x0: i0 * step,
    y0: j0 * step,
    step,
    columns: i1 - i0 + 1,
    rows: j1 - j0 + 1,
  }
}

/**
 * Where and when a letter's terrain is sampled. One heightmap across the
 * text: in document px, at the start time. Per letter: from the letter's own
 * grid corner, `order` (its place among the letters drawn, from 0) time
 * steps after the start.
 */
export function letterSampling(
  area: GridArea,
  order: number,
  terrain: TerrainOptions,
): { time: number; origin: { x: number; y: number } } {
  return terrain.perLetter
    ? {
        time: terrain.time + order * terrain.timeStep,
        origin: { x: area.x0, y: area.y0 },
      }
    : { time: terrain.time, origin: { x: 0, y: 0 } }
}

/** The letter's terrain: see letterSampling. */
export function glyphTerrain(
  glyph: GlyphOutline,
  order: number,
  terrain: TerrainOptions,
  sampleStep: number,
): TopoGrid | null {
  const area = glyphGrid(glyph, sampleStep)
  if (!area) {
    return null
  }
  const { time, origin } = letterSampling(area, order, terrain)
  return { ...area, data: sampleTerrain(area, terrain, time, origin).data }
}

/**
 * The contour lines of a letter's terrain, cut to the letter and smoothed
 * with `fit`: lines that cross the outline end on it, loops wholly inside
 * stay closed.
 */
export function glyphLines(
  glyph: GlyphOutline,
  grid: TopoGrid,
  contours: ContourOptions,
): TopoLine[] {
  const levels = contourLevels(
    Math.round(clamp(contours.levels, 1, MAX_LEVELS)),
  )
  const fitError = clamp(contours.fitError, MIN_FIT_ERROR)
  const traced = traceContours(
    { width: grid.columns, height: grid.rows, data: grid.data },
    levels,
  )
  const result: TopoLine[] = []
  for (const line of traced) {
    const points = line.points.map((p) => ({
      x: grid.x0 + p.x * grid.step,
      y: grid.y0 + p.y * grid.step,
    }))
    for (const run of clipLine(points, glyph.commands, grid.step / 4096)) {
      const commands = fit(run.points, fitError, { closed: run.closed })
      if (commands.some((c) => c.type === "cubicTo")) {
        result.push({ commands, level: line.level })
      }
    }
  }
  return result
}

/** A letter filled with its terrain's contour lines. */
export function topoGlyph(
  glyph: GlyphOutline,
  order: number,
  terrain: TerrainOptions,
  contours: ContourOptions,
): TopoGlyph {
  const grid = glyphTerrain(glyph, order, terrain, contours.sampleStep)
  return {
    glyph: glyph.index,
    lines: grid ? glyphLines(glyph, grid, contours) : [],
    grid,
  }
}
