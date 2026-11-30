import { readFileSync } from "node:fs"
import { beforeAll, describe, expect, it } from "vitest"
import { Font, initText } from "text-shape"
import { contains } from "vector-path-tools"
import { defaultDoc } from "@/state/document"
import { isIndexLine } from "@/lib/canvas/style"
import { layoutText } from "."
import type { GlyphOutline } from "./glyphs"
import { sampleTerrain } from "@/lib/terrain/heightmap"
import { glyphGrid, glyphTerrain, topoGlyph } from "./topo"

let font: Font
let glyphs: GlyphOutline[]
beforeAll(async () => {
  await initText(
    readFileSync("node_modules/text-shape/wasm/text_shape_bg.wasm"),
  )
  font = Font.fromBytes(readFileSync("public/fonts/BricolageGrotesque.ttf"))
  glyphs = layoutText(font, { ...defaultDoc, text: "HO" })
})

const { terrain, contours } = defaultDoc

describe("topoGlyph", () => {
  it("keeps every line's points inside its letter", () => {
    for (const g of glyphs) {
      const t = topoGlyph(g, g.index, terrain, {
        ...contours,
        levels: 20,
      })
      expect(t.lines.length).toBeGreaterThan(5)
      for (const line of t.lines) {
        for (const c of line.commands) {
          if (c.type === "close") continue
          expect(contains(g.commands, c.x, c.y)).toBe(true)
        }
      }
    }
  })

  it("is the same every time", () => {
    const [g] = glyphs
    expect(topoGlyph(g, 0, terrain, contours)).toEqual(
      topoGlyph(g, 0, terrain, contours),
    )
  })

  it("gives levels from 0 up, within the number of levels", () => {
    const [g] = glyphs
    const levels = topoGlyph(g, 0, terrain, {
      ...contours,
      levels: 7,
    }).lines.map((l) => l.level)
    expect(Math.min(...levels)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...levels)).toBeLessThan(7)
  })

  it("works with any settings a file could hold", () => {
    const [g] = glyphs
    const t = topoGlyph(
      g,
      0,
      { ...terrain, scale: -5, octaves: 0 },
      { levels: 1e9, sampleStep: 0, fitError: 0 },
    )
    for (const line of t.lines) {
      expect(line.commands.flatMap((c) => Object.values(c))).not.toContain(NaN)
    }
    // the levels are capped and the step at least 1 px
    expect(new Set(t.lines.map((l) => l.level)).size).toBeLessThanOrEqual(60)
    expect(t.grid!.step).toBeGreaterThanOrEqual(1)
  })
})

describe("one heightmap, or one per letter", () => {
  /**
   * The second letter's heights, paired with one terrain sampled across both
   * letters at the start time, at the same points.
   */
  function againstOneTerrain(patch: Partial<typeof terrain>) {
    const [a, b] = glyphs
    const options = { ...terrain, ...patch }
    const ga = glyphGrid(a, 4)!
    const tb = glyphTerrain(b, 1, options, 4)!
    const x0 = Math.min(ga.x0, tb.x0)
    const y0 = Math.min(ga.y0, tb.y0)
    const whole = sampleTerrain(
      {
        x0,
        y0,
        step: 4,
        columns: Math.round((tb.x0 - x0) / 4) + tb.columns,
        rows: Math.round(
          (Math.max(ga.y0 + ga.rows * 4, tb.y0 + tb.rows * 4) - y0) / 4,
        ),
      },
      options,
      options.time,
    )
    const pairs: [number, number][] = []
    for (let j = 0; j < tb.rows; j++) {
      for (let i = 0; i < tb.columns; i++) {
        const wi = Math.round((tb.x0 - x0) / 4) + i
        const wj = Math.round((tb.y0 - y0) / 4) + j
        pairs.push([
          whole.data[wj * whole.width + wi],
          tb.data[j * tb.columns + i],
        ])
      }
    }
    return pairs
  }

  /** The two letters' heights at the same place from each one's corner */
  function sameCorner(timeStep: number) {
    const [a, b] = glyphs
    const options = { ...terrain, perLetter: true, timeStep }
    const ta = glyphTerrain(a, 0, options, 4)!
    const tb = glyphTerrain(b, 1, options, 4)!
    const pairs: [number, number][] = []
    for (let j = 0; j < Math.min(ta.rows, tb.rows); j++) {
      for (let i = 0; i < Math.min(ta.columns, tb.columns); i++) {
        pairs.push([ta.data[j * ta.columns + i], tb.data[j * tb.columns + i]])
      }
    }
    return pairs
  }

  it("is one terrain across the letters when not per letter", () => {
    // the time step only counts per letter
    const pairs = againstOneTerrain({ perLetter: false, timeStep: 0.5 })
    expect(pairs.length).toBeGreaterThan(100)
    for (const [whole, letter] of pairs) expect(letter).toBe(whole)
  })

  it("starts each letter's own terrain afresh, per letter", () => {
    expect(
      againstOneTerrain({ perLetter: true, timeStep: 0 }).some(
        ([a, b]) => a !== b,
      ),
    ).toBe(true)
    // with no time step, every letter's terrain is the same from its corner
    for (const [a, b] of sameCorner(0)) expect(b).toBe(a)
  })

  it("makes each letter a time step later than the one before", () => {
    expect(sameCorner(0.5).some(([a, b]) => a !== b)).toBe(true)
    const [a] = glyphs
    const options = { ...terrain, perLetter: true, timeStep: 0.5 }
    // the first letter is at the start time
    expect(glyphTerrain(a, 0, options, 4)).toEqual(
      glyphTerrain(a, 0, { ...options, timeStep: 0 }, 4),
    )
    // the third, two steps on: the same as the first at start + 1
    expect(glyphTerrain(a, 2, options, 4)).toEqual(
      glyphTerrain(a, 0, { ...options, time: options.time + 1 }, 4),
    )
  })

  it("puts letters' grids on the same points, multiples of the step", () => {
    for (const g of glyphs) {
      const area = glyphGrid(g, 4)!
      expect(area.x0 % 4).toBe(0)
      expect(area.y0 % 4).toBe(0)
    }
  })
})

describe("isIndexLine", () => {
  it("is every Nth level, counting from 1, and none at 0", () => {
    const lines = { ...defaultDoc.lines, indexEvery: 5 }
    const index = Array.from({ length: 12 }, (_, i) => i).filter((i) =>
      isIndexLine(i, lines),
    )
    expect(index).toEqual([4, 9])
    expect(isIndexLine(4, { ...lines, indexEvery: 0 })).toBe(false)
  })
})
