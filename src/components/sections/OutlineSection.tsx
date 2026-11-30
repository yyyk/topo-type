import { ColorField } from "@/components/ColorField"
import { NumberInput } from "@/components/NumberInput"
import { PanelSection } from "@/components/PanelSection"
import { SwitchField } from "@/components/SwitchField"
import type { Update } from "@/hooks/useDocument"
import type { Doc } from "@/state/document"

/** The letters' own outline, stroked over the contour lines when shown. */
export function OutlineSection({ doc, update }: { doc: Doc; update: Update }) {
  const o = doc.outline
  return (
    <PanelSection title="Outline">
      <SwitchField
        label="Show"
        checked={o.show}
        onChange={(show) => update("outline", { show })}
      />
      <ColorField
        label="Colour"
        value={o.color}
        onChange={(color) => update("outline", { color })}
      />
      <NumberInput
        label="Width"
        value={o.width}
        min={0.1}
        max={20}
        step={0.1}
        unit="px"
        onChange={(v) => update("outline", { width: v })}
      />
    </PanelSection>
  )
}
