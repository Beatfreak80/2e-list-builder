import { useEffect, useRef, useState } from 'react'
import { factionById, factions } from '../data/factions/index.ts'
import { armyCost, context, createEntry, findUnit, validate } from '../engine/engine.ts'
import type { Army } from '../engine/types.ts'
import { decodeArmy, readFile, toFile } from '../state/share.ts'
import { createArmy, getArmies, importArmies, restoreArmy } from '../state/store.ts'
import { Banner } from './Banner.tsx'
import { go, swap } from './nav.ts'
import { download, pts, toast } from './helpers.ts'
import { Group, Leader, PickRow, Sheet } from './parts.tsx'

function NewArmy({ onClose }: { onClose: () => void }) {
  const [faction, setFaction] = useState(factions[0].id)
  const f = factionById(faction)!
  const [name, setName] = useState('')
  const [limit, setLimit] = useState('2000')
  const size = Math.floor(Number(limit))
  const valid = size >= 100 && size <= 20000
  const create = () => {
    const army = createArmy({
      name: name.trim() || f.name, faction, limit: size, cardRule: 'once', extras: false,
      entries: (f.starter ?? []).map(id => createEntry(f, id)),
    })
    swap(`army/${army.id}`)
  }
  return (
    <Sheet title="New army" onClose={onClose}>
      {() => (
        <form className="form" onSubmit={e => { e.preventDefault(); if (valid) create() }}>
          {factions.length > 1 && <fieldset><legend>Army</legend>{factions.map(x => <PickRow key={x.id} radio on={x.id === faction} name={x.name} price="" onPick={() => setFaction(x.id)} />)}</fieldset>}
          <label>Name<input value={name} onChange={e => setName(e.target.value)} placeholder={f.name} maxLength={80} /></label>
          <label>Game size in points<input inputMode="numeric" value={limit} onFocus={e => e.target.select()} onChange={e => setLimit(e.target.value.replace(/\D/g, ''))} aria-invalid={!valid} /></label>
          {!valid && <p className="why">Enter a size between 100 and 20,000 points.</p>}
          <button className="solid big" disabled={!valid}>Start the {f.name} army</button>
          <p className="fine">Starts with: {(f.starter ?? []).map(id => findUnit(f, id)?.name).join(', ')}.</p>
        </form>
      )}
    </Sheet>
  )
}

export function ArmiesPage({ armies }: { armies: Army[] }) {
  const [adding, setAdding] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const onFile = async (f?: File) => {
    if (!f) return
    const found = readFile(await f.text())
    if (!found.length) return toast('No armies found in that file.')
    const n = importArmies(found)
    toast(n ? `${n} ${n === 1 ? 'army' : 'armies'} imported.` : 'You already have everything in that file.')
  }
  return (
    <><Banner tab="armies" />
    <main className="page">
      <h1 className="title">Army Lists</h1>
      <p className="lede">Warhammer 40,000, second edition</p>
      {armies.length === 0 && <p>Choose a game size, then add your units. The app adds up the points and checks the codex rules as you go.</p>}
      <button className="solid big" onClick={() => setAdding(true)}>New army</button>
      <ul className="plain">
        {armies.map(a => {
          const f = factionById(a.faction)
          if (!f) return null
          const errors = validate(context(a, f)).filter(i => i.level === 'error').length
          return (
            <li key={a.id}>
              <a className="entry" href={`#/army/${a.id}`}>
                <Leader className="unit-name" left={a.name} right={`${armyCost(f, a)} / ${a.limit}`} />
                <span className="entry-sum">{f.name}. {a.entries.length} {a.entries.length === 1 ? 'unit' : 'units'}. {errors ? <b className="bad">{errors} to fix</b> : <b className="good">Legal</b>}</span>
              </a>
            </li>
          )
        })}
      </ul>
      <Group title="Backup" flat>
        <p>Your armies are saved in this browser only. Clearing its data deletes them, so keep a backup file.</p>
        <div className="row">
          <button disabled={!armies.length} onClick={() => download(`2e-army-lists-${new Date().toISOString().slice(0, 10)}.json`, toFile(getArmies()))}>Back up all armies</button>
          <button onClick={() => file.current?.click()}>Import a file</button>
        </div>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={e => { void onFile(e.target.files?.[0]); e.target.value = '' }} />
      </Group>
      <p className="fine">
        Unofficial, free fan project. Warhammer 40,000 and its names belong to Games Workshop, who have not approved or endorsed it.
        Rules here are short summaries: keep your codex to hand. Imperial Guard points checked against <a href="https://2ed1993.com/factions">2ed1993.com</a>. The Necrons are from an unofficial, home-made codex.
      </p>
      {adding && <NewArmy onClose={() => setAdding(false)} />}
    </main></>
  )
}

/** Opening a shared link shows the army first; nothing is saved until you say so. */
export function ImportPage({ code }: { code: string }) {
  const [army, setArmy] = useState<Army | null | undefined>()
  useEffect(() => { let live = true; void decodeArmy(code).then(a => { if (live) setArmy(a) }); return () => { live = false } }, [code])
  if (army === undefined) return <main className="page"><p>Opening the list…</p></main>
  const f = army && factionById(army.faction)
  if (!army || !f) return <main className="page"><h1 className="title">Link not readable</h1><p>Part of the link may be missing. Ask for it again, or for the army as a file.</p><p><a href="#/">See your armies</a></p></main>
  return (
    <main className="page">
      <h1 className="title">Shared army</h1>
      <Leader className="unit-name" left={army.name} right={pts(armyCost(f, army))} />
      <p>{f.name}, {army.entries.length} units, for a {army.limit}-point game.</p>
      <ul className="lines">{army.entries.map(e => <li key={e.id}>{f.units.find(u => u.id === e.unit)?.name ?? e.unit}</li>)}</ul>
      <button className="solid big" onClick={() => { restoreArmy(army); swap(`army/${army.id}`) }}>Save to my armies</button>
      <button className="big" onClick={() => go('')}>Don’t save</button>
    </main>
  )
}
