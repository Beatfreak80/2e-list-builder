import { entryName } from '../engine/engine.ts'
import type { Army, Faction } from '../engine/types.ts'
import { updateArmy } from '../state/store.ts'
import { toast } from './helpers.ts'

/** Takes a unit out of the army, with an Undo that puts it back where it was. */
export function removeUnit(army: Army, f: Faction, id: string) {
  const at = army.entries.findIndex(e => e.id === id)
  if (at < 0) return
  const gone = army.entries[at]
  updateArmy(army.id, a => ({ ...a, entries: a.entries.filter(e => e.id !== id) }))
  toast(`${entryName(f, gone)} removed.`, () => updateArmy(army.id, a => ({ ...a, entries: a.entries.toSpliced(at, 0, gone) })))
}
