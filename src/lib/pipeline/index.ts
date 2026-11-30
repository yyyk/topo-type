import { Typography, type Font } from "text-shape"
import type { Doc } from "@/state/document"
import { featureSettings } from "@/lib/fonts"
import { layoutToGlyphs, type GlyphOutline } from "./glyphs"
import { removeOverlaps } from "./overlaps"
import { topoGlyph, type TopoGlyph } from "./topo"

/*
 * The steps from the document to what's drawn, each a plain function of the
 * one before: text → glyphs → each letter's terrain → its contour lines. The
 * app lays the text out, and a worker (src/pipeline.worker.ts) does the rest,
 * keeping the terrains when only the lines' settings change; buildTopo runs
 * them all at once.
 */

/** The document's text settings: what the layout depends on */
export type TextSettings = Pick<
  Doc,
  | "text"
  | "size"
  | "letterSpacing"
  | "wordSpacing"
  | "variations"
  | "features"
  | "kerning"
  | "lineHeight"
  | "align"
  | "wrap"
  | "wrapWidth"
>

/** The text laid out in `font`: each glyph's outline, its overlaps removed. */
export function layoutText(font: Font, text: TextSettings): GlyphOutline[] {
  const layout = new Typography()
    .textFont(font, text.size)
    .textProperties({
      letterSpacing: text.letterSpacing,
      wordSpacing: text.wordSpacing,
      fontVariationSettings: text.variations,
      fontFeatures: featureSettings(text.features),
      fontKerning: text.kerning ? "auto" : "none",
    })
    .textLeading(text.size * text.lineHeight)
    .textAlign(text.align)
    .textWrap("word")
    .layout(text.text, 0, text.size, text.wrap ? text.wrapWidth : undefined)
  return layoutToGlyphs(layout).map((g) => ({
    ...g,
    commands: removeOverlaps(g.commands),
  }))
}

/**
 * Every letter filled with its terrain's contour lines, in order: each
 * letter's place among them (from 0) is its order for the time step.
 */
export function topoGlyphs(
  glyphs: readonly GlyphOutline[],
  terrain: Doc["terrain"],
  contours: Doc["contours"],
): TopoGlyph[] {
  return glyphs.map((g, order) => topoGlyph(g, order, terrain, contours))
}

/** Everything the pipeline makes, step by step. */
export interface Built {
  /** The laid-out glyphs: their outlines, and the "Original outlines" view */
  glyphs: GlyphOutline[]
  /** Each letter's contour lines and terrain: what's drawn and exported */
  topo: TopoGlyph[]
}

/** All the steps at once, for a document: what the canvas draws. */
export function buildTopo(doc: Doc, font: Font): Built {
  const glyphs = layoutText(font, doc)
  return { glyphs, topo: topoGlyphs(glyphs, doc.terrain, doc.contours) }
}
