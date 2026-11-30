import { contains, type PathCommand, type Point } from "vector-path-tools"

/** A part of a line inside a shape */
export interface Run {
  points: Point[]
  /** A loop entirely inside: the last point joins back to the first */
  closed: boolean
}

/** At most this many halvings to find where a segment crosses the outline */
const MAX_BISECTIONS = 30

/**
 * The parts of a polyline inside `shape`'s fill (nonzero, so holes are
 * outside), in order. A line closed by repeating its first point that is all
 * inside stays one closed run (without the repeated point); otherwise each run
 * is open, starting and ending on the outline: where a segment crosses it,
 * the crossing is found by halving the segment until it's within
 * `tolerance`. Only the line's own points are tested, so a line that leaves
 * and comes back between two of them (through a part of the shape thinner
 * than their spacing) isn't cut there.
 */
export function clipLine(
  line: readonly Point[],
  shape: readonly PathCommand[],
  tolerance: number,
): Run[] {
  if (line.length < 2) {
    return []
  }
  const first = line[0]
  const last = line[line.length - 1]
  const closed = first.x === last.x && first.y === last.y
  let points = closed ? line.slice(0, -1) : line.slice()
  let inside = points.map((p) => contains(shape, p.x, p.y))

  if (inside.every((v) => v)) {
    return [{ points, closed }]
  }
  if (inside.every((v) => !v)) {
    return []
  }
  if (closed) {
    // start from a point outside, so no run is split at the loop's start
    const start = inside.indexOf(false)
    points = [...points.slice(start), ...points.slice(0, start), points[start]]
    inside = [...inside.slice(start), ...inside.slice(0, start), false]
  }

  // where the segment from `a` (inside) to `b` (outside) crosses the outline
  const crossing = (a: Point, b: Point): Point => {
    let lo = a
    let hi = b
    for (let i = 0; i < MAX_BISECTIONS; i++) {
      if (Math.hypot(hi.x - lo.x, hi.y - lo.y) <= tolerance) break
      const mid = { x: (lo.x + hi.x) / 2, y: (lo.y + hi.y) / 2 }
      if (contains(shape, mid.x, mid.y)) lo = mid
      else hi = mid
    }
    return lo
  }

  const runs: Run[] = []
  let run: Point[] | null = inside[0] ? [points[0]] : null
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (inside[i]) {
      if (!run) run = [crossing(b, a)] // entering
      run.push(b)
    } else if (run) {
      run.push(crossing(a, b)) // leaving
      runs.push({ points: run, closed: false })
      run = null
    }
  }
  if (run) {
    runs.push({ points: run, closed: false })
  }
  return runs.filter((r) => r.points.length >= 2)
}
