import { describe, expect, it } from "vitest"
import type { PathCommand, Point } from "vector-path-tools"
import { clipLine } from "./clip"

/** A square, clockwise on screen, or the other way round (a hole). */
const square = (x: number, y: number, side: number, hole = false) => {
  const corners = [
    { x, y },
    { x: x + side, y },
    { x: x + side, y: y + side },
    { x, y: y + side },
  ]
  if (hole) corners.reverse()
  return [
    { type: "moveTo" as const, ...corners[0] },
    ...corners.slice(1).map((p) => ({ type: "lineTo" as const, ...p })),
    { type: "close" as const },
  ]
}
const box: PathCommand[] = square(0, 0, 10)
const ring: PathCommand[] = [...square(0, 0, 30), ...square(10, 10, 10, true)]

/** Points every `step` from (x0, y) to (x1, y) */
const across = (x0: number, x1: number, y: number, step = 1): Point[] =>
  Array.from({ length: Math.round((x1 - x0) / step) + 1 }, (_, i) => ({
    x: x0 + i * step,
    y,
  }))

/** A loop of `n` points around (cx, cy), closed by repeating the first */
const circle = (cx: number, cy: number, r: number, n = 24): Point[] => {
  const points = Array.from({ length: n }, (_, i) => ({
    x: cx + r * Math.cos((i / n) * 2 * Math.PI),
    y: cy + r * Math.sin((i / n) * 2 * Math.PI),
  }))
  return [...points, points[0]]
}

describe("clipLine", () => {
  it("cuts a line where it crosses the outline", () => {
    const runs = clipLine(across(-5.5, 15.5, 5), box, 1e-6)
    expect(runs).toHaveLength(1)
    const [run] = runs
    expect(run.closed).toBe(false)
    expect(run.points[0].x).toBeCloseTo(0, 5)
    expect(run.points[run.points.length - 1].x).toBeCloseTo(10, 5)
    expect(run.points.every((p) => p.x >= -1e-6 && p.x <= 10 + 1e-6)).toBe(true)
  })

  it("leaves out a letter's hole", () => {
    const runs = clipLine(across(-5.5, 35.5, 15), ring, 1e-6)
    expect(runs).toHaveLength(2)
    const ends = runs.map((r) => [
      r.points[0].x,
      r.points[r.points.length - 1].x,
    ])
    expect(ends[0][0]).toBeCloseTo(0, 5)
    expect(ends[0][1]).toBeCloseTo(10, 5)
    expect(ends[1][0]).toBeCloseTo(20, 5)
    expect(ends[1][1]).toBeCloseTo(30, 5)
  })

  it("keeps a loop wholly inside closed, and drops one wholly outside", () => {
    const inside = clipLine(circle(5, 5, 3), box, 1e-6)
    expect(inside).toHaveLength(1)
    expect(inside[0].closed).toBe(true)
    expect(inside[0].points).toHaveLength(24) // without the repeated point
    expect(clipLine(circle(50, 50, 3), box, 1e-6)).toEqual([])
  })

  it("cuts a loop across the outline into one run, not split at its start", () => {
    // centred on the right edge, starting at angle 0 (outside): the part
    // inside is one arc
    const runs = clipLine(circle(10, 5, 3), box, 1e-6)
    expect(runs).toHaveLength(1)
    expect(runs[0].closed).toBe(false)
    for (const p of [runs[0].points[0], runs[0].points.at(-1)!]) {
      expect(p.x).toBeCloseTo(10, 5)
    }
    // and the same loop starting at angle π, inside the square
    const fromInside = circle(10, 5, 3)
    const rotated = [...fromInside.slice(12, -1), ...fromInside.slice(0, 13)]
    expect(clipLine(rotated, box, 1e-6)).toHaveLength(1)
  })
})
