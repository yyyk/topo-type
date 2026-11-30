import { describe, expect, it } from "vitest"
import { defaultDoc, type Doc } from "./document"
import { parseDoc, serializeDoc } from "./document-file"

const file = (doc: unknown, extra: object = {}) =>
  JSON.stringify({ format: "topo-type", version: 1, doc, ...extra })

describe("serializeDoc and parseDoc", () => {
  it("round-trip a document", () => {
    const doc: Doc = {
      ...defaultDoc,
      text: "Hi\nthere",
      font: "roboto-flex",
      variations: { wght: 700, wdth: 80 },
      features: { ss01: true, liga: false },
      terrain: {
        ...defaultDoc.terrain,
        seed: 42,
        perLetter: true,
        timeStep: 0.3,
      },
      contours: { levels: 24, sampleStep: 2, fitError: 0.5 },
      lines: { ...defaultDoc.lines, color: "#ff0000", indexEvery: 0 },
      outline: { show: true, width: 1, color: "#00ff00" },
      appearance: { background: "#ffffff" },
      export: {
        format: "png",
        scale: 1,
        svgBackground: true,
        pngBackground: false,
      },
    }
    expect(parseDoc(serializeDoc(doc))).toEqual(doc)
  })

  it("fills in settings an older file doesn't have", () => {
    const doc = parseDoc(file({ text: "Old", contours: { levels: 4 } }))
    expect(doc.text).toBe("Old")
    expect(doc.contours).toEqual({ ...defaultDoc.contours, levels: 4 })
    expect(doc.terrain).toEqual(defaultDoc.terrain)
  })

  it("ignores values of the wrong type, and settings it doesn't know", () => {
    const doc = parseDoc(
      file({
        size: "big",
        terrain: { seed: Infinity, scale: 80 },
        outline: { show: "yes", width: 3 },
        variations: { wght: 700, wdth: "wide" },
        features: { ss01: true, liga: 1 },
        unknown: 1,
      }),
    )
    expect(doc.size).toBe(defaultDoc.size)
    expect(doc.terrain).toEqual({ ...defaultDoc.terrain, scale: 80 })
    expect(doc.outline).toEqual({ ...defaultDoc.outline, width: 3 })
    expect(doc.variations).toEqual({ wght: 700 })
    expect(doc.features).toEqual({ ss01: true })
    expect("unknown" in doc).toBe(false)
  })

  it("takes hex colours only", () => {
    const doc = parseDoc(
      file({
        lines: { color: "#00ff00" },
        outline: { color: "red" },
        appearance: { background: "#12" },
      }),
    )
    expect(doc.lines.color).toBe("#00ff00")
    expect(doc.outline.color).toBe(defaultDoc.outline.color)
    expect(doc.appearance.background).toBe(defaultDoc.appearance.background)
  })

  it("takes only the known values for a setting with a few choices", () => {
    const doc = parseDoc(
      file({ align: "sideways", export: { format: "gif", scale: 3 } }),
    )
    expect(doc.align).toBe(defaultDoc.align)
    expect(doc.export.format).toBe(defaultDoc.export.format)
    expect(doc.export.scale).toBe(3)
  })

  it("rejects what isn't one of the app's documents", () => {
    expect(() => parseDoc("not json")).toThrow("isn't valid JSON")
    expect(() => parseDoc(JSON.stringify({ text: "x" }))).toThrow(
      "isn't a topo-type document",
    )
    expect(() => parseDoc(file([]))).toThrow("isn't a topo-type document")
    expect(() => parseDoc(file({}, { version: 99 }))).toThrow("newer version")
    // a type-refit file is another app's
    expect(() =>
      parseDoc(JSON.stringify({ format: "type-refit", version: 1, doc: {} })),
    ).toThrow("isn't a topo-type document")
  })
})
