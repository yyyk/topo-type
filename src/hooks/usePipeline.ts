import { useEffect, useMemo, useRef, useState } from "react"
import type { Font } from "text-shape"
import { layoutText, type Built } from "@/lib/pipeline"
import type { Doc } from "@/state/document"
import type { TopoRequest, TopoResponse } from "@/pipeline.worker"

const EMPTY: Built = { glyphs: [], topo: [] }

/**
 * The pipeline (src/lib/pipeline): the text laid out here, each letter's
 * terrain and contour lines in a worker (src/pipeline.worker.ts), so the panel
 * stays smooth while they're made. While the worker is busy, only the latest
 * settings are kept: scrubbing never queues up stale work. What it returns is
 * the last finished result, with `updating` while a newer one is on its way.
 */
export function usePipeline(
  doc: Doc,
  font: Font,
): { built: Built; updating: boolean } {
  const glyphs = useMemo(
    () =>
      layoutText(font, {
        text: doc.text,
        size: doc.size,
        letterSpacing: doc.letterSpacing,
        wordSpacing: doc.wordSpacing,
        variations: doc.variations,
        features: doc.features,
        kerning: doc.kerning,
        lineHeight: doc.lineHeight,
        align: doc.align,
        wrap: doc.wrap,
        wrapWidth: doc.wrapWidth,
      }),
    [
      font,
      doc.text,
      doc.size,
      doc.letterSpacing,
      doc.wordSpacing,
      doc.variations,
      doc.features,
      doc.kerning,
      doc.lineHeight,
      doc.align,
      doc.wrap,
      doc.wrapWidth,
    ],
  )

  const [built, setBuilt] = useState<Built>(EMPTY)
  const [updating, setUpdating] = useState(false)
  const workerRef = useRef<Worker | null>(null)
  const busyRef = useRef(false)
  const pendingRef = useRef<TopoRequest | null>(null)
  const nextId = useRef(0)

  useEffect(() => {
    const worker = new Worker(
      new URL("../pipeline.worker.ts", import.meta.url),
      {
        type: "module",
      },
    )
    workerRef.current = worker
    worker.onmessage = (e: MessageEvent<TopoResponse>) => {
      setBuilt({ glyphs: e.data.glyphs, topo: e.data.topo })
      const pending = pendingRef.current
      if (pending) {
        pendingRef.current = null
        worker.postMessage(pending)
      } else {
        busyRef.current = false
        setUpdating(false)
      }
    }
    return () => {
      worker.terminate()
      workerRef.current = null
      busyRef.current = false
      pendingRef.current = null
    }
  }, [])

  useEffect(() => {
    const worker = workerRef.current
    if (!worker) {
      return
    }
    const request: TopoRequest = {
      id: nextId.current++,
      glyphs,
      terrain: doc.terrain,
      contours: doc.contours,
    }
    if (busyRef.current) {
      pendingRef.current = request
    } else {
      busyRef.current = true
      worker.postMessage(request)
    }
    setUpdating(true)
  }, [glyphs, doc.terrain, doc.contours])

  return { built, updating }
}
