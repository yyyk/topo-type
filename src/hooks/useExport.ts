import { download } from "@/lib/export/download"
import { topoToPng } from "@/lib/export/png"
import { topoToSvg } from "@/lib/export/svg"
import type { Built } from "@/lib/pipeline"
import type { Doc } from "@/state/document"
import type { Notify } from "./useNotice"

/**
 * Export, as the document's export settings say: copy or download, SVG or
 * PNG, of the letters' contour lines. The PNG is drawn as the canvas is.
 */
export function useExport(doc: Doc, built: Built, notify: Notify) {
  // something to draw: contour lines, or the outline
  const drawn =
    built.topo.some((t) => t.lines.length > 0) ||
    (doc.outline.show && doc.outline.width > 0 && built.glyphs.length > 0)
  const isSvg = doc.export.format === "svg"
  const background = (on: boolean) => (on ? doc.appearance.background : null)

  const svg = () =>
    topoToSvg(
      built,
      doc.lines,
      doc.outline,
      background(doc.export.svgBackground),
    )
  const png = () =>
    topoToPng(
      built,
      doc.lines,
      doc.outline,
      doc.export.scale,
      background(doc.export.pngBackground),
    )

  const copy = async () => {
    const text = isSvg ? svg() : null
    if (isSvg ? !text : !drawn) {
      notify("export", "Nothing to copy.", true)
      return
    }
    try {
      if (text) {
        await navigator.clipboard.writeText(text)
      } else {
        // the PNG as a promise, as Safari needs: the copy has to start
        // straight from the click, before the PNG is made
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": png() }),
        ])
      }
      notify("export", `Copied as ${isSvg ? "SVG" : "PNG"}.`)
    } catch (e) {
      notify("export", `Couldn't copy: ${(e as Error).message}`, true)
    }
  }

  const save = async () => {
    const text = isSvg ? svg() : null
    if (isSvg ? !text : !drawn) {
      notify("export", "Nothing to download.", true)
      return
    }
    if (text) {
      download("topo-type.svg", text, "image/svg+xml")
      return
    }
    try {
      download(`topo-type@${doc.export.scale}x.png`, await png())
    } catch (e) {
      notify("export", `Couldn't make the PNG: ${(e as Error).message}`, true)
    }
  }

  return { copy, download: save }
}
