// Ported from experiments001 (src/lib/contours.ts), with each line's level
// index added to the result.

import type { Grid } from "./heightmap"
import type { Point } from "vector-path-tools"

// Consecutive points closer than this are merged: they add nothing to the line, and give
// fit (vector-path-tools) unreliable directions to work with.
const MIN_POINT_DISTANCE = 1e-3

/** A contour line, in grid coordinates (one unit per grid step) */
export interface ContourLine {
  /** The index of its level, in the levels traced */
  level: number
  points: Point[]
}

/**
 * Marching squares: samples the points where the heightmap crosses each level
 * and chains them into ordered polylines, each with the index of its level in
 * `levels`. Closed loops repeat their first point at the end.
 */
export function traceContours(map: Grid, levels: number[]): ContourLine[] {
  const { width, height, data } = map

  // Every crossing lies on a grid edge, so edges are the graph nodes.
  // Horizontal edge (x,y)-(x+1,y) has id y*width+x; vertical edge (x,y)-(x,y+1) is offset by width*height.
  // Buffers are shared across levels; only the nodes a level touched get reset.
  const vOffset = width * height
  const nodeCount = 2 * width * height
  const px = new Float64Array(nodeCount)
  const py = new Float64Array(nodeCount)
  const links = new Int32Array(nodeCount * 2).fill(-1) // each node has at most 2 neighbors
  const degree = new Uint8Array(nodeCount)
  const visited = new Uint8Array(nodeCount)

  const lines: ContourLine[] = []

  for (const [levelIndex, level] of levels.entries()) {
    const touched: number[] = []

    const crossing = (
      id: number,
      ax: number,
      ay: number,
      va: number,
      bx: number,
      by: number,
      vb: number,
    ) => {
      if (degree[id] === 0) {
        const t = (level - va) / (vb - va)
        px[id] = ax + (bx - ax) * t
        py[id] = ay + (by - ay) * t
        touched.push(id)
      }
      return id
    }

    const connect = (a: number, b: number) => {
      links[a * 2 + degree[a]++] = b
      links[b * 2 + degree[b]++] = a
    }

    for (let y = 0; y < height - 1; y++) {
      for (let x = 0; x < width - 1; x++) {
        const i = y * width + x
        const vtl = data[i]
        const vtr = data[i + 1]
        const vbr = data[i + width + 1]
        const vbl = data[i + width]
        const tl = vtl >= level
        const tr = vtr >= level
        const br = vbr >= level
        const bl = vbl >= level
        if (tl === tr && tr === br && br === bl) continue

        // crossed edges, clockwise: top, right, bottom, left
        const top = tl !== tr ? crossing(i, x, y, vtl, x + 1, y, vtr) : -1
        const right =
          tr !== br
            ? crossing(vOffset + i + 1, x + 1, y, vtr, x + 1, y + 1, vbr)
            : -1
        const bottom =
          bl !== br ? crossing(i + width, x, y + 1, vbl, x + 1, y + 1, vbr) : -1
        const left =
          tl !== bl ? crossing(vOffset + i, x, y, vtl, x, y + 1, vbl) : -1

        if (top !== -1 && right !== -1 && bottom !== -1 && left !== -1) {
          // saddle: use the cell center to decide which diagonal corners are connected
          const center = (vtl + vtr + vbr + vbl) / 4 >= level
          if (center === tl) {
            // tl and br joined through the center; lines cut off tr and bl
            connect(top, right)
            connect(bottom, left)
          } else {
            connect(left, top)
            connect(right, bottom)
          }
        } else {
          // exactly two edges are crossed
          const a = top !== -1 ? top : right !== -1 ? right : bottom
          const b = left !== -1 ? left : bottom !== -1 ? bottom : right
          connect(a, b)
        }
      }
    }

    // Chain the edge graph into polylines. Every node has 1 (map border) or 2 neighbors.
    const walk = (start: number): Point[] => {
      const line: Point[] = []
      let prev = -1
      let current = start
      while (true) {
        visited[current] = 1
        line.push({ x: px[current], y: py[current] })
        const a = links[current * 2]
        const b = links[current * 2 + 1]
        let next = -1
        if (a !== -1 && a !== prev && !visited[a]) next = a
        else if (b !== -1 && b !== prev && !visited[b]) next = b
        if (next === -1) break
        prev = current
        current = next
      }
      // closed loop: walked back next to the start
      if (
        line.length > 2 &&
        (links[current * 2] === start || links[current * 2 + 1] === start)
      ) {
        line.push({ x: px[start], y: py[start] })
      }
      return line
    }

    // open lines first, starting from their ends, so they aren't walked from the middle
    for (const id of touched) {
      if (degree[id] === 1 && !visited[id])
        lines.push({ level: levelIndex, points: walk(id) })
    }
    for (const id of touched) {
      if (!visited[id]) lines.push({ level: levelIndex, points: walk(id) })
    }

    for (const id of touched) {
      degree[id] = 0
      visited[id] = 0
      links[id * 2] = -1
      links[id * 2 + 1] = -1
    }
  }

  return lines
    .map((line) => ({ ...line, points: dedupe(line.points) }))
    .filter((line) => line.points.length >= 2)
}

function dedupe(line: Point[]): Point[] {
  const result: Point[] = [line[0]]
  for (let i = 1; i < line.length; i++) {
    const last = result[result.length - 1]
    if (
      Math.hypot(line[i].x - last.x, line[i].y - last.y) > MIN_POINT_DISTANCE
    ) {
      result.push(line[i])
    }
  }
  return result
}

/** `count` evenly spaced levels strictly between 0 and 1. */
export function contourLevels(count: number): number[] {
  return Array.from({ length: count }, (_, i) => (i + 1) / (count + 1))
}
