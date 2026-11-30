/** The panel's tabs */
export type PanelTab = "text" | "terrain" | "output"

/** How the canvas shows the document: not part of it (not saved) */
export interface ViewOptions {
  /** The panel's open tab */
  tab: PanelTab
  /** The letters' outlines, as thin lines */
  ghost: boolean
  /** Each letter's terrain in grey, under its lines */
  heightmap: boolean
}

export const defaultView: ViewOptions = {
  tab: "terrain",
  ghost: false,
  heightmap: false,
}
