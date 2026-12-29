import { useMemo } from 'react'
import { addWarning, context, createEntry, entryCost, profiles } from '../engine/engine.ts'
import type { Army, Faction } from '../engine/types.ts'
import { updateArmy } from '../state/store.ts'
import { DrillBanner } from './Banner.tsx'
import { swap } from './nav.ts'
import { pts } from './helpers.ts'
import { Leader, StatTable } from './parts.tsx'

export function AddPage({ army, faction: f, band }: { army: Army; faction: Faction; band: string }) {
  const b = f.bands.find(x => x.id === band) ?? f.bands[0]
  const rows = useMemo(() => {
    const ctx = context(army, f)
    return f.units.filter(u => u.band === b.id && !u.hidden && (!u.extra || army.extras)).map(u => ({ u, entry: createEntry(f, u.id), why: addWarning(ctx, u.id) }))
  }, [army, f, b])
  const add = (id: string) => {
    const entry = createEntry(f, id)
    updateArmy(army.id, a => ({ ...a, entries: [...a.entries, entry] }))
    swap(`army/${army.id}/unit/${entry.id}`)
  }
  return (
    <div className="drill">
    <DrillBanner army={army} faction={f} kind="Choose a unit to add" title={<span className="l">{b.name}</span>} />
    <main className="page">
      <ul className="plain">
        {rows.map(({ u, entry, why }) => (
          <li key={u.id}>
            <button className="entry" onClick={() => add(u.id)}>
              <Leader className="unit-name" left={u.name} right={u.pointsNote && !/\+/.test(u.pointsNote) ? (u.pointsNote.startsWith('from') ? `from ${pts(entryCost(f, entry))}` : u.pointsNote) : pts(entryCost(f, entry))} />
              <span className="entry-sum">{u.blurb}</span>
              <StatTable profiles={u.profiles.length ? u.profiles : profiles(u, entry)} />
              {why && <span className="entry-sum why">{why}</span>}
            </button>
          </li>
        ))}
      </ul>
    </main></div>
  )
}
