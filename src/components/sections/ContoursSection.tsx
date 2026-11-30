import { NumberInput } from "@/components/NumberInput"
import { PanelSection } from "@/components/PanelSection"
import type { Update } from "@/hooks/useDocument"
import type { TopoGlyph } from "@/lib/pipeline/topo"
import { MAX_LEVELS } from "@/lib/pipeline/topo"
import type { Doc } from "@/state/document"

/**
 * Where the lines are drawn: at Levels heights, traced on a grid of Sample
 * step px, then smoothed into curves within Fit error. Below, how many lines
 * and Béziers they make, and whether newer ones are on their way.
 */
export function ContoursSection({
  doc,
  update,
  topo,
  updating,
}: {
  doc: Doc
  update: Update
  topo: readonly TopoGlyph[]
  updating: boolean
}) {
  let lines = 0
  let curves = 0
  for (const t of topo) {
    lines += t.lines.length
    for (const line of t.lines)
      for (const c of line.commands) if (c.type === "cubicTo") curves++
  }
  const c = doc.contours
  return (
    <PanelSection title="Contours">
      <NumberInput
        label="Levels"
        value={c.levels}
        min={1}
        max={MAX_LEVELS}
        onChange={(v) => update("contours", { levels: v })}
      />
      <NumberInput
        label="Sample step"
        value={c.sampleStep}
        min={1}
        max={50}
        step={0.5}
        unit="px"
        onChange={(v) => update("contours", { sampleStep: v })}
      />
      <NumberInput
        label="Fit error"
        value={c.fitError}
        min={0.1}
        max={20}
        step={0.1}
        unit="px"
        onChange={(v) => update("contours", { fitError: v })}
      />
      <p className="text-xs text-muted-foreground tabular-nums">
        {lines} lines → {curves} béziers{updating ? " · updating…" : ""}
      </p>
    </PanelSection>
  )
}
