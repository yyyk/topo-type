import type { PathCommand } from "vector-path-tools"
import type { Built } from "@/lib/pipeline"
import type { TopoGrid } from "@/lib/pipeline/topo"
import type { LineStyle, OutlineStyle } from "@/state/document"
import { toScreen, type ScreenTransform } from "./screen"
import { lineWidth } from "./style"

/** The original outlines, on any line colour */
const GHOST = "rgb(255 45 85 / 0.8)"

/** The commands as a Path2D, built directly rather than from an SVG string. */
export function toPath2D(commands: readonly PathCommand[]): Path2D {
  const path = new Path2D()
  for (const c of commands) {
    switch (c.type) {
      case "moveTo":
        path.moveTo(c.x, c.y)
        break
      case "lineTo":
        path.lineTo(c.x, c.y)
        break
      case "quadTo":
        path.quadraticCurveTo(c.cx, c.cy, c.x, c.y)
        break
      case "cubicTo":
        path.bezierCurveTo(c.c1x, c.c1y, c.c2x, c.c2y, c.x, c.y)
        break
      case "close":
        path.closePath()
        break
      default: {
        const unhandled: never = c
        throw new Error(`Unknown command: ${JSON.stringify(unhandled)}`)
      }
    }
  }
  return path
}

export interface DrawOptions {
  lines: LineStyle
  outline: OutlineStyle
  /** device px: a line that's 1 px on screen (the original outlines') */
  hairline: number
  /** Each letter's terrain in grey, under its lines */
  heightmap?: boolean
  /** The letters' outlines as thin lines, over everything */
  ghost?: boolean
}

/** A letter's terrain as an image, one pixel per sample, darker lower. */
function terrainImage(grid: TopoGrid): OffscreenCanvas | null {
  const canvas = new OffscreenCanvas(grid.columns, grid.rows)
  const ctx = canvas.getContext("2d")
  if (!ctx) {
    return null
  }
  const image = ctx.createImageData(grid.columns, grid.rows)
  for (let i = 0; i < grid.data.length; i++) {
    const v = Math.round(grid.data[i] * 255)
    image.data[i * 4] = v
    image.data[i * 4 + 1] = v
    image.data[i * 4 + 2] = v
    image.data[i * 4 + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

/**
 * Draws the letters' contour lines on `ctx`, whose transform must be the
 * identity: `view` takes the document to device px. Each line is stroked at
 * its level's width (butt caps, so it stops at the letter's outline), then the
 * outline when it's shown. The canvas and the PNG export both draw with this,
 * so they match.
 */
export function drawTopo(
  ctx: CanvasRenderingContext2D,
  { glyphs, topo }: Built,
  view: ScreenTransform,
  { lines, outline, hairline, heightmap = false, ghost = false }: DrawOptions,
) {
  const path = (commands: readonly PathCommand[]) =>
    toPath2D(toScreen(commands, view, null))
  const outlines = new Map(glyphs.map((g) => [g.index, g.commands]))

  if (heightmap) {
    for (const t of topo) {
      const commands = outlines.get(t.glyph)
      const image = t.grid && commands && terrainImage(t.grid)
      if (!t.grid || !image) continue
      // each sample's pixel centred on its grid point
      const g = t.grid
      ctx.save()
      ctx.clip(path(commands!))
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(
        image,
        (g.x0 - g.step / 2) * view.scale + view.x,
        (g.y0 - g.step / 2) * view.scale + view.y,
        g.columns * g.step * view.scale,
        g.rows * g.step * view.scale,
      )
      ctx.restore()
    }
  }

  ctx.strokeStyle = lines.color
  ctx.lineCap = "butt"
  ctx.lineJoin = "round"
  for (const t of topo) {
    for (const line of t.lines) {
      ctx.lineWidth = lineWidth(line.level, lines) * view.scale
      ctx.stroke(path(line.commands))
    }
  }

  if (outline.show && outline.width > 0) {
    ctx.strokeStyle = outline.color
    ctx.lineWidth = outline.width * view.scale
    ctx.lineJoin = "miter"
    for (const g of glyphs) ctx.stroke(path(g.commands))
  }

  if (ghost) {
    ctx.strokeStyle = GHOST
    ctx.lineWidth = hairline
    ctx.lineJoin = "miter"
    for (const g of glyphs) ctx.stroke(path(g.commands))
  }
}
