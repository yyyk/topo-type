import { describe, expect, it } from "vitest"
import { defaultDoc } from "@/state/document"
import { contourLevels, traceContours } from "./contours"
import { sampleTerrain, type Grid } from "./heightmap"
import { createNoise } from "./noise"

const terrain = defaultDoc.terrain

describe("createNoise", () => {
  it("gives the same values for the same seed, and others for another", () => {
    const a = createNoise(1)
    const b = createNoise(1)
    const c = createNoise(2)
    const points = [0.3, 1.7, 5.5, 12.25].map((v) => [v, v * 0.7, v * 0.1])
    for (const [x, y, z] of points) {
      expect(a(x, y, z)).toBe(b(x, y, z))
    }
    expect(points.some(([x, y, z]) => a(x, y, z) !== c(x, y, z))).toBe(true)
  })

  it("stays within about 0–1", () => {
    const n = createNoise(3)
    for (let i = 0; i < 1000; i++) {
      const v = n(i * 0.37, i * 0.11, i * 0.05)
      expect(v).toBeGreaterThanOrEqual(-0.05)
      expect(v).toBeLessThanOrEqual(1.05)
    }
  })
})

describe("sampleTerrain", () => {
  const area = { x0: 0, y0: 0, step: 4, columns: 10, rows: 10 }

  it("is in 0–1, the same every time", () => {
    const a = sampleTerrain(area, terrain, 0)
    expect(a.data.every((v) => v >= 0 && v <= 1)).toBe(true)
    expect(sampleTerrain(area, terrain, 0)).toEqual(a)
  })

  it("gives a point the same height whatever grid it's on", () => {
    // a bigger grid, starting 2 steps earlier each way
    const a = sampleTerrain(area, terrain, 0.3)
    const b = sampleTerrain(
      { x0: -8, y0: -8, step: 4, columns: 20, rows: 20 },
      terrain,
      0.3,
    )
    for (let j = 0; j < 10; j++) {
      for (let i = 0; i < 10; i++) {
        expect(b.data[(j + 2) * 20 + i + 2]).toBe(a.data[j * 10 + i])
      }
    }
  })

  it("changes with the time, a little for a small step", () => {
    const a = sampleTerrain(area, terrain, 0)
    const b = sampleTerrain(area, terrain, 0.01)
    let worst = 0
    let moved = 0
    a.data.forEach((v, i) => {
      worst = Math.max(worst, Math.abs(v - b.data[i]))
      if (v !== b.data[i]) moved++
    })
    expect(moved).toBeGreaterThan(50)
    expect(worst).toBeLessThan(0.05)
  })

  it("works with out-of-range settings", () => {
    const odd = {
      ...terrain,
      scale: 0,
      octaves: 100,
      persistence: 5,
      lacunarity: 0,
    }
    const g = sampleTerrain(area, odd, 0)
    expect(g.data.every((v) => Number.isFinite(v))).toBe(true)
  })
})

describe("traceContours", () => {
  const grid = (
    w: number,
    h: number,
    f: (x: number, y: number) => number,
  ): Grid => {
    const data = new Float32Array(w * h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) data[y * w + x] = f(x, y)
    return { width: w, height: h, data }
  }

  it("traces a bump as one closed loop", () => {
    const bump = grid(11, 11, (x, y) =>
      Math.exp(-((x - 5) ** 2 + (y - 5) ** 2) / 8),
    )
    const lines = traceContours(bump, [0.5])
    expect(lines).toHaveLength(1)
    const { points } = lines[0]
    expect(points[0]).toEqual(points[points.length - 1])
    expect(lines[0].level).toBe(0)
  })

  it("traces a slope as open lines ending on the grid's edges, by level", () => {
    const slope = grid(11, 6, (x) => x / 10)
    const lines = traceContours(slope, contourLevels(3))
    expect(lines.map((l) => l.level)).toEqual([0, 1, 2])
    for (const { points } of lines) {
      const ends = [points[0], points[points.length - 1]]
      for (const p of ends) expect([0, 5]).toContain(p.y)
    }
  })
})
