import { ColorField } from "@/components/ColorField"
import { NumberInput } from "@/components/NumberInput"
import { PanelSection } from "@/components/PanelSection"
import type { Update } from "@/hooks/useDocument"
import type { Doc } from "@/state/document"

/**
 * How the contour lines look: their width and colour, and every Nth level an
 * index line, drawn wider (as on a map). Index every 0: no index lines.
 */
export function LinesSection({ doc, update }: { doc: Doc; update: Update }) {
  const l = doc.lines
  return (
    <PanelSection title="Lines">
      <ColorField
        label="Colour"
        value={l.color}
        onChange={(color) => update("lines", { color })}
      />
      <NumberInput
        label="Width"
        value={l.width}
        min={0.1}
        max={20}
        step={0.1}
        unit="px"
        onChange={(v) => update("lines", { width: v })}
      />
      <NumberInput
        label="Index every"
        value={l.indexEvery}
        min={0}
        max={20}
        onChange={(v) => update("lines", { indexEvery: v })}
      />
      <NumberInput
        label="Index width"
        value={l.indexWidth}
        min={0.1}
        max={20}
        step={0.1}
        unit="px"
        onChange={(v) => update("lines", { indexWidth: v })}
      />
    </PanelSection>
  )
}
