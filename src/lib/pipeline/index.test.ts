import { readFileSync } from "node:fs"
import { beforeAll, describe, expect, it } from "vitest"
import { Font, initText } from "text-shape"
import { defaultDoc, type Doc } from "@/state/document"
import { buildTopo, layoutText } from "."

// the real engine, as the app loads it, but from disk
let font: Font
beforeAll(async () => {
  await initText(
    readFileSync("node_modules/text-shape/wasm/text_shape_bg.wasm"),
  )
  font = Font.fromBytes(readFileSync("public/fonts/BricolageGrotesque.ttf"))
})

const doc = (patch: Partial<Doc> = {}): Doc => ({
  ...defaultDoc,
  text: "Ho",
  ...patch,
})

describe("layoutText", () => {
  it("gives a glyph per letter that draws, spaces left out", () => {
    expect(layoutText(font, doc({ text: "Ho" }))).toHaveLength(2)
    expect(layoutText(font, doc({ text: "H o" }))).toHaveLength(2)
    expect(layoutText(font, doc({ text: "" }))).toHaveLength(0)
  })
})

describe("buildTopo", () => {
  it("is the same every time for the same document", () => {
    expect(buildTopo(doc(), font)).toEqual(buildTopo(doc(), font))
  })

  it("fills every letter with contour lines, as cubics", () => {
    const built = buildTopo(doc({ text: "Topo" }), font)
    expect(built.topo.map((t) => t.glyph)).toEqual(
      built.glyphs.map((g) => g.index),
    )
    for (const t of built.topo) {
      expect(t.lines.length).toBeGreaterThan(0)
      for (const line of t.lines) {
        expect(line.commands[0].type).toBe("moveTo")
        expect(
          line.commands
            .slice(1)
            .every((c) => c.type === "cubicTo" || c.type === "close"),
        ).toBe(true)
      }
    }
  })

  it("changes with the terrain, and keeps the letters as they are", () => {
    const a = buildTopo(doc(), font)
    const b = buildTopo(
      doc({ terrain: { ...defaultDoc.terrain, time: 0.5 } }),
      font,
    )
    expect(b.glyphs).toEqual(a.glyphs)
    expect(b.topo).not.toEqual(a.topo)
  })
})
