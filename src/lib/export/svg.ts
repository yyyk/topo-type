import type { Built } from "@/lib/pipeline"
import { shapesBounds } from "@/lib/canvas/bounds"
import { lineWidth, widestStroke } from "@/lib/canvas/style"
import { toSvgPath } from "@/lib/svg-path"
import type { LineStyle, OutlineStyle } from "@/state/document"

/** Decimals kept in exported coordinates: 1/1000 px. */
const SVG_DIGITS = 3

/** A value safe inside an XML attribute. */
const attr = (value: string | number) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")

/**
 * The letters' contour lines as an SVG document, as they look on the canvas,
 * sized to what they draw: on `background` (a rectangle under them), or
 * transparent with null, so pasted into Figma it's only the lines. A group
 * per letter, with a stroked path per line (index lines at their width) and,
 * when shown, the letter's outline. Null when there's nothing to draw.
 */
export function topoToSvg(
  { glyphs, topo }: Built,
  lines: LineStyle,
  outline: OutlineStyle,
  background: string | null = null,
): string | null {
  const box = shapesBounds(glyphs, widestStroke(lines, outline))
  if (!box) {
    return null
  }
  const round = (v: number) => Number(v.toFixed(SVG_DIGITS))
  const x = round(box.minX)
  const y = round(box.minY)
  const width = round(box.maxX - box.minX)
  const height = round(box.maxY - box.minY)

  const outlines = new Map(glyphs.map((g) => [g.index, g.commands]))
  const groups: string[] = []
  for (const t of topo) {
    const paths = t.lines.map(
      (line) =>
        `    <path d="${toSvgPath(line.commands, SVG_DIGITS)}" stroke-width="${attr(round(lineWidth(line.level, lines)))}"/>`,
    )
    const commands = outlines.get(t.glyph)
    const edge =
      outline.show && outline.width > 0 && commands
        ? [
            `    <path d="${toSvgPath(commands, SVG_DIGITS)}" stroke="${attr(outline.color)}" stroke-width="${attr(round(outline.width))}" stroke-linejoin="miter"/>`,
          ]
        : []
    if (paths.length || edge.length) {
      groups.push(
        `  <g fill="none" stroke="${attr(lines.color)}" stroke-linecap="butt" stroke-linejoin="round">`,
        ...paths,
        ...edge,
        "  </g>",
      )
    }
  }
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}">`,
    ...(background
      ? [
          `  <rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${attr(background)}"/>`,
        ]
      : []),
    ...groups,
    "</svg>",
    "",
  ].join("\n")
}
