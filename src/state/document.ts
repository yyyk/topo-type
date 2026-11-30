import type { ContourOptions } from "@/lib/pipeline/topo"
import type { TerrainOptions } from "@/lib/terrain/heightmap"

export type TextAlign = "left" | "center" | "right"

/** How the contour lines look (colours in hex, #rrggbb) */
export interface LineStyle {
  /** px */
  width: number
  color: string
  /** Every Nth level is an index line, drawn thicker; 0 for none */
  indexEvery: number
  /** px: the index lines' width */
  indexWidth: number
}

/** The letters' own outline, drawn over the lines */
export interface OutlineStyle {
  show: boolean
  /** px */
  width: number
  color: string
}

export interface Appearance {
  /** The canvas behind the letters: shown and saved, not in the SVG */
  background: string
}

export interface Doc {
  text: string
  /** A FontEntry id: a built-in font, or an uploaded one */
  font: string
  /** Variable axis values by tag, e.g. { wght: 700 }; unset axes are at their default */
  variations: Record<string, number>
  /** OpenType features turned on or off by tag; unset ones are at their default */
  features: Record<string, boolean>
  kerning: boolean
  size: number // px
  letterSpacing: number // px
  wordSpacing: number // px
  lineHeight: number // × size: baseline to baseline
  align: TextAlign
  /** Wrap lines at wrapWidth, at word breaks */
  wrap: boolean
  wrapWidth: number // px
  terrain: TerrainOptions
  contours: ContourOptions
  lines: LineStyle
  outline: OutlineStyle
  appearance: Appearance
  export: ExportOptions
}

/** What Export makes, and how */
export interface ExportOptions {
  format: "svg" | "png"
  /** PNG only: px per document px (1×, 2×) */
  scale: number
  /** On the Canvas colour, or transparent: for each format */
  svgBackground: boolean
  pngBackground: boolean
}

export const defaultDoc: Doc = {
  text: "Topo Type",
  font: "jost",
  variations: {},
  features: {},
  kerning: true,
  size: 200,
  letterSpacing: 18,
  wordSpacing: 0,
  lineHeight: 1.25,
  align: "left",
  wrap: false,
  wrapWidth: 1000,
  terrain: {
    seed: 7,
    scale: 73,
    octaves: 4,
    persistence: 0.5,
    lacunarity: 2,
    time: 0,
    perLetter: true,
    timeStep: 1,
  },
  contours: { levels: 13, sampleStep: 4, fitError: 1 },
  lines: { width: 1, color: "#020020", indexEvery: 0, indexWidth: 2 },
  outline: { show: false, width: 2, color: "#020020" },
  appearance: { background: "#eeeeee" },
  export: {
    format: "svg",
    scale: 2,
    svgBackground: false,
    pngBackground: true,
  },
}
