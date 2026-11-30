import { describe, expect, it } from "vitest"
import type { PathCommand } from "vector-path-tools"
import { defaultDoc } from "@/state/document"
import { toSvgPath } from "@/lib/svg-path"
import type { Built } from "@/lib/pipeline"
import { topoToSvg } from "./svg"

const square: PathCommand[] = [
  { type: "moveTo", x: 0, y: 0 },
  { type: "lineTo", x: 10, y: 0 },
  { type: "lineTo", x: 10, y: 10 },
  { type: "lineTo", x: 0, y: 10 },
  { type: "close" },
]
const across = (y: number): PathCommand[] => [
  { type: "moveTo", x: 0, y },
  { type: "cubicTo", c1x: 3, c1y: y, c2x: 7, c2y: y, x: 10, y },
]
const built: Built = {
  glyphs: [{ index: 0, cluster: 0, commands: square }],
  topo: [
    {
      glyph: 0,
      grid: null,
      lines: [
        { commands: across(2), level: 0 },
        { commands: across(5), level: 4 }, // the 5th: an index line
      ],
    },
  ],
}
const lines = { width: 1, color: "#123456", indexEvery: 5, indexWidth: 3 }
const outline = { show: false, width: 2, color: "#654321" }

/** The value of every `name="…"` in the svg, in order. */
const values = (svg: string, name: string) =>
  [...svg.matchAll(new RegExp(` ${name}="([^"]*)"`, "g"))].map((m) => m[1])

describe("topoToSvg", () => {
  it("strokes each line at its level's width, in a group per letter", () => {
    const svg = topoToSvg(built, lines, outline)!
    expect(svg.match(/<g /g)).toHaveLength(1)
    expect(values(svg, "d")).toEqual([
      toSvgPath(across(2), 3),
      toSvgPath(across(5), 3),
    ])
    expect(values(svg, "stroke-width")).toEqual(["1", "3"])
    expect(values(svg, "stroke")).toEqual(["#123456"])
    expect(values(svg, "fill")).toEqual(["none"])
    // sized to the letter, grown by half the widest line
    expect(values(svg, "viewBox")).toEqual(["-1.5 -1.5 13 13"])
  })

  it("adds the outline when it's shown, and grows to fit it", () => {
    const svg = topoToSvg(built, lines, { ...outline, show: true, width: 5 })!
    expect(values(svg, "d")).toHaveLength(3)
    expect(values(svg, "d")[2]).toBe(toSvgPath(square, 3))
    expect(values(svg, "stroke")).toContain("#654321")
    expect(values(svg, "viewBox")).toEqual(["-2.5 -2.5 15 15"])
  })

  it("draws every line at the line width without index lines", () => {
    const svg = topoToSvg(built, { ...lines, indexEvery: 0 }, outline)!
    expect(values(svg, "stroke-width")).toEqual(["1", "1"])
  })

  it("puts the background under the lines when asked", () => {
    const svg = topoToSvg(built, lines, outline, "#eeeeee")!
    expect(svg).toContain('fill="#eeeeee"')
    expect(svg.indexOf("<rect")).toBeLessThan(svg.indexOf("<g "))
  })

  it("escapes colours, so a colour can't break the markup", () => {
    const svg = topoToSvg(
      built,
      { ...lines, color: '"/><script>' },
      outline,
      '"/><script>',
    )!
    expect(svg).not.toContain("<script>")
  })

  it("is null when there's nothing to draw", () => {
    expect(topoToSvg({ glyphs: [], topo: [] }, lines, outline)).toBeNull()
    expect(defaultDoc.outline.show).toBe(false)
  })
})
