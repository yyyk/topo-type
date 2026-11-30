import { NumberInput } from "@/components/NumberInput"
import { PanelSection } from "@/components/PanelSection"
import { SeedField } from "@/components/SeedField"
import { SwitchField } from "@/components/SwitchField"
import type { SetDoc, Update } from "@/hooks/useDocument"
import type { Doc } from "@/state/document"

/**
 * The terrain behind the contour lines: Perlin noise, layered in octaves,
 * from the seed, starting at Start time (moving it morphs the terrain). One
 * heightmap across the whole text, or Per letter: each letter its own, each a
 * Time step later than the letter before.
 */
export function TerrainSection({
  doc,
  setDoc,
  update,
}: {
  doc: Doc
  setDoc: SetDoc
  update: Update
}) {
  const t = doc.terrain
  return (
    <PanelSection title="Terrain">
      <SeedField doc={doc} setDoc={setDoc} />
      <NumberInput
        label="Scale"
        value={t.scale}
        min={10}
        max={2000}
        unit="px"
        onChange={(v) => update("terrain", { scale: v })}
      />
      <NumberInput
        label="Octaves"
        value={t.octaves}
        min={1}
        max={8}
        onChange={(v) => update("terrain", { octaves: v })}
      />
      <NumberInput
        label="Persistence"
        value={t.persistence}
        min={0}
        max={1}
        step={0.01}
        onChange={(v) => update("terrain", { persistence: v })}
      />
      <NumberInput
        label="Lacunarity"
        value={t.lacunarity}
        min={1}
        max={4}
        step={0.01}
        onChange={(v) => update("terrain", { lacunarity: v })}
      />
      <NumberInput
        label="Start time"
        value={t.time}
        min={0}
        max={100}
        step={0.01}
        onChange={(v) => update("terrain", { time: v })}
      />
      <SwitchField
        label="Per letter"
        // both one line, so the panel doesn't jump when it changes
        hint={
          t.perLetter ? "A heightmap per letter" : "One heightmap for the text"
        }
        checked={t.perLetter}
        onChange={(perLetter) => update("terrain", { perLetter }, false)}
      />
      {/* always there, so the panel doesn't jump when Per letter changes */}
      <NumberInput
        label="Time step"
        value={t.timeStep}
        min={0}
        max={10}
        step={0.01}
        disabled={!t.perLetter}
        onChange={(v) => update("terrain", { timeStep: v })}
      />
    </PanelSection>
  )
}
