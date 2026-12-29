import { useState } from 'react'
import { bandCosts, context, entryCost, entryName, findUnit, validate } from '../engine/engine.ts'
import type { Army, Faction } from '../engine/types.ts'
import { encodeArmy, toFile } from '../state/share.ts'
import { cloneEntry } from '../engine/engine.ts'
import { createArmy, deleteArmy, restoreArmy, updateArmy } from '../state/store.ts'
import { Banner } from './Banner.tsx'
import { go, swap } from './nav.ts'
import { removeUnit } from './removeUnit.ts'
import { download, pts, toast } from './helpers.ts'
import { Group, Leader, PickRow, Sheet, UnitName } from './parts.tsx'
import { armyText, bought } from './summary.ts'

export function ArmyPage({ army, faction: f, recent }: { army: Army; faction: Faction; recent: string }) {
  const [sheet, setSheet] = useState<'issues' | 'limits' | 'settings' | 'share' | null>(null)
  const ctx = context(army, f)
  const issues = validate(ctx)
  const errors = issues.filter(i => i.level === 'error')
  const spent = bandCosts(f, army.entries)
  const limits = f.bands.map(b => {
    const share = b.maxPct ?? b.minPct ?? 100
    const target = Math.round((army.limit * share) / 100)
    const used = spent[b.id]
    const max = b.maxPct !== undefined
    const bad = max ? used > target : used < target
    const text = max ? `${used} of ${target} allowed` : used >= target ? `${used} (${target} needed)` : `${used} of ${target} needed`
    const meter = <span className="meter" aria-hidden="true"><i className={bad ? 'bad' : ''} style={{ width: `${Math.min(100, target ? (used / target) * 100 : 0)}%` }} /></span>
    return { id: b.id, name: b.name, share: `${share}%${max ? '' : '+'}`, used, bad, text, meter }
  })
  const flagged = new Set(errors.map(i => i.entry))

  return (
    <>
      <Banner tab="army" army={army} faction={f}>
        {issues.length === 0
          ? <span className="verdict ok">Legal army</span>
          : <button className={`verdict ${errors.length ? 'no' : ''}`} onClick={() => setSheet('issues')}>{errors.length ? `${errors.length} to fix` : `${issues.length} to check`}</button>}
        <button className="gauges" onClick={() => setSheet('limits')} aria-label={`Army limits. ${limits.map(l => `${l.name}: ${l.text}`).join('. ')}`}>
          {limits.map(l => <span key={l.id} className="gauge"><span className="gauge-text"><span>{l.name}</span><b className={l.bad ? 'bad' : ''}>{l.used}</b></span>{l.meter}</span>)}
        </button>
      </Banner>
      <main className="page">
        <div className="army-head">
          <h1 className="title">{army.name}</h1>
          <button aria-label="Edit details" onClick={() => setSheet('settings')}>Edit</button>
          <button aria-label="Share or export" onClick={() => setSheet('share')}>Share</button>
        </div>

        {f.bands.map(b => {
          const entries = army.entries.filter(e => (findUnit(f, e.unit)?.band ?? f.bands[0].id) === b.id)
          const available = f.units.some(u => u.band === b.id && !u.hidden)
          return (
            <Group key={b.id} title={b.name} note={entries.length > 0 && pts(spent[b.id])}>
              {!available && <p className="fine">{b.note}</p>}
              <ul className="plain">
                {entries.map(e => {
                  const u = findUnit(f, e.unit)
                  const what = u ? bought(f, u, e) : ['Not known to this version of the app']
                  return (
                    <li key={e.id} id={`unit-${e.id}`} className={`army-row ${e.id === recent ? 'recent' : ''}`}>
                      <a className="entry" href={`#/army/${army.id}/unit/${e.id}`}>
                        <Leader className="unit-name" left={<UnitName f={f} e={e} />} right={pts(entryCost(f, e))} />
                        <span className="entry-sum">
                          {flagged.has(e.id) && <b className="bad">To fix. </b>}
                          {what.length ? `${what.join(', ')}.` : 'Standard equipment.'}
                        </span>
                      </a>
                      <button className="row-x" aria-label={`Remove ${entryName(f, e)}`} title="Remove" onClick={() => removeUnit(army, f, e.id)}><span aria-hidden="true">×</span></button>
                    </li>
                  )
                })}
              </ul>
              {available && <a className="button add" href={`#/army/${army.id}/add/${b.id}`}>Add to {b.name}</a>}
            </Group>
          )
        })}
        {army.notes?.trim() && <Group title="Notes" flat><p className="notes">{army.notes}</p></Group>}
      </main>

      {sheet === 'limits' && (
        <Sheet title="Army limits" onClose={() => setSheet(null)}>
          {() => (
            <>
              <section><h3>Points</h3>
                {limits.map(l => <div className="band-row" key={l.id}><b>{l.name}</b><span className="pct">{l.share}</span><span className="band-text"><span className={l.bad ? 'bad' : ''}>{l.text}</span>{l.meter}</span></div>)}
              </section>
              {f.structure && <section><h3>Units</h3>
                {f.structure(ctx).map(r => <div key={r.label} className="struct"><Leader left={r.label} right={<b className={r.used > r.max ? 'bad' : ''}>{r.used} of {r.max}</b>} /><small>{r.help}</small></div>)}
              </section>}
            </>
          )}
        </Sheet>
      )}
      {sheet === 'issues' && (
        <Sheet title={errors.length ? 'To fix' : 'To check'} onClose={() => setSheet(null)} sub="You can keep building in any order. These are the rules the list doesn’t meet yet.">
          {() => issues.map((i, n) => (
            <div key={n} className="issue">
              <p>{i.level === 'note' && <b>Check: </b>}{i.text}{i.ref && <small> {i.ref}</small>}</p>
              {i.entry && <button onClick={() => swap(`army/${army.id}/unit/${i.entry}`)}>Open unit</button>}
            </div>
          ))}
        </Sheet>
      )}
      {sheet === 'settings' && <Settings army={army} faction={f} onClose={() => setSheet(null)} />}
      {sheet === 'share' && <Share army={army} faction={f} onClose={() => setSheet(null)} />}
    </>
  )
}

function Settings({ army, faction: f, onClose }: { army: Army; faction: Faction; onClose: () => void }) {
  const set = (x: Partial<Army>) => updateArmy(army.id, a => ({ ...a, ...x }))
  const [limit, setLimit] = useState(String(army.limit))
  return (
    <Sheet title="Army details" onClose={onClose}>
      {() => (
        <div className="form">
          <label>Name<input value={army.name} maxLength={80} onChange={e => set({ name: e.target.value })} /></label>
          <label>Game size in points<input inputMode="numeric" value={limit} onChange={e => { const v = e.target.value.replace(/\D/g, ''); setLimit(v); if (Number(v) >= 100) set({ limit: Number(v) }) }} /></label>
          {!f.rarityLimits && <fieldset role="radiogroup">
            <legend>Repeating wargear cards</legend>
            <PickRow radio on={army.cardRule === 'once'} name="One of each card" price="" detail="Codex p73: the same card can’t go to two characters." onPick={() => set({ cardRule: 'once' })} />
            <PickRow radio on={army.cardRule === 'rarity'} name="By rarity" price="" detail="White Dwarf 195: any number of Uncommon cards, one of each Unique, and Rare cards limited to how many were printed." onPick={() => set({ cardRule: 'rarity' })} />
          </fieldset>}
          {f.units.some(u => u.extra || u.options.some(o => o.extra)) && <fieldset>
            <legend>Optional units and upgrades</legend>
            <PickRow on={army.extras} name="White Dwarf and Citadel Journal" price="" detail="Tank Commanders, carapace armour for tank crews, Demolition Teams. Agree with your opponent first." onPick={() => set({ extras: !army.extras })} />
          </fieldset>}
          <label>Notes<textarea rows={4} value={army.notes ?? ''} maxLength={5000} onChange={e => set({ notes: e.target.value })} /></label>
          <div className="row">
            <button onClick={() => {
              const { id: _i, created: _c, updated: _u, ...rest } = army
              const copy = createArmy({ ...rest, name: `${army.name} (copy)`, entries: army.entries.map(cloneEntry) })
              swap(`army/${copy.id}`)
              toast('Army copied.')
            }}>Copy this army</button>
            <button className="danger" onClick={() => { deleteArmy(army.id); swap(''); toast(`${army.name} deleted.`, () => { restoreArmy(army); go(`army/${army.id}`) }) }}>Delete army</button>
          </div>
        </div>
      )}
    </Sheet>
  )
}

function Share({ army, faction: f, onClose }: { army: Army; faction: Faction; onClose: () => void }) {
  const copy = async (text: string, done: string) => {
    try { await navigator.clipboard.writeText(text); toast(done) } catch { toast('This browser blocked copying. Export the file instead.') }
  }
  const link = async () => `${location.href.split('#')[0]}#/import/${await encodeArmy(army)}`
  return (
    <Sheet title="Share or export" onClose={onClose}>
      {close => (
        <div className="form">
          <p>Links hold the whole list, so your opponent can open it without an account.</p>
          {typeof navigator.share === 'function' && <button className="solid big" onClick={async () => { try { await navigator.share({ title: army.name, url: await link() }) } catch { /* cancelled */ } }}>Send a link</button>}
          <button className="big" onClick={async () => { await copy(await link(), 'Link copied.'); close() }}>Copy link</button>
          <button className="big" onClick={async () => { await copy(armyText(f, army), 'List copied as text.'); close() }}>Copy as text</button>
          <button className="big" onClick={() => { download(`${army.name.replace(/[^\w -]/g, '').trim() || 'army'}.json`, toFile([army])); close() }}>Export file</button>
        </div>
      )}
    </Sheet>
  )
}
