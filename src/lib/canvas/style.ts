import type { LineStyle, OutlineStyle } from "@/state/document"

/** Whether a level's lines are index lines: every Nth, counting from 1 */
export const isIndexLine = (level: number, lines: LineStyle) =>
  lines.indexEvery > 0 && (level + 1) % Math.round(lines.indexEvery) === 0

/** px: a line's width at its level */
export const lineWidth = (level: number, lines: LineStyle) =>
  isIndexLine(level, lines) ? lines.indexWidth : lines.width

/**
 * px: the widest stroke drawn, contour line or outline. The drawing reaches at
 * most half of it beyond the letters' outlines.
 */
export const widestStroke = (lines: LineStyle, outline: OutlineStyle) =>
  Math.max(
    lines.width,
    lines.indexEvery > 0 ? lines.indexWidth : 0,
    outline.show ? outline.width : 0,
  )
