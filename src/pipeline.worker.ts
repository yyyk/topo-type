import type { GlyphOutline } from "@/lib/pipeline/glyphs"
import {
  glyphGrid,
  glyphLines,
  letterSampling,
  type ContourOptions,
  type TopoGlyph,
  type TopoGrid,
} from "@/lib/pipeline/topo"
import { sampleTerrain, type TerrainOptions } from "@/lib/terrain/heightmap"

/** What the app asks for: every letter's contour lines */
export interface TopoRequest {
  id: number
  glyphs: GlyphOutline[]
  terrain: TerrainOptions
  contours: ContourOptions
}

export interface TopoResponse {
  id: number
  /** The glyphs asked for, so what's drawn always matches its lines */
  glyphs: GlyphOutline[]
  topo: TopoGlyph[]
}

// Each letter's terrain, by everything it depends on: changing the levels or
// the fit error, or other letters, keeps it. Only the last request's are kept.
let grids = new Map<string, TopoGrid>()

self.onmessage = (e: MessageEvent<TopoRequest>) => {
  const { id, glyphs, terrain, contours } = e.data
  const next = new Map<string, TopoGrid>()
  const topo = glyphs.map((glyph, order): TopoGlyph => {
    const area = glyphGrid(glyph, contours.sampleStep)
    if (!area) {
      return { glyph: glyph.index, lines: [], grid: null }
    }
    const { time, origin } = letterSampling(area, order, terrain)
    const key = JSON.stringify([terrain, time, origin, area])
    let grid = grids.get(key) ?? next.get(key)
    if (!grid) {
      grid = { ...area, data: sampleTerrain(area, terrain, time, origin).data }
    }
    next.set(key, grid)
    return {
      glyph: glyph.index,
      lines: glyphLines(glyph, grid, contours),
      grid,
    }
  })
  grids = next
  const response: TopoResponse = { id, glyphs, topo }
  self.postMessage(response)
}
