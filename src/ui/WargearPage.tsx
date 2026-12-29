import { useMemo, useState } from 'react'
import { datafaxes } from '../data/datafaxes.ts'
import { factionById, factions } from '../data/factions/index.ts'
import { rules } from '../data/rules.ts'
import { traits, weapons } from '../data/weapons.ts'
import { catalog } from '../engine/engine.ts'
import { lastArmy, useArmies } from '../state/store.ts'
import { Banner } from './Banner.tsx'
import { DatafaxView } from './DatafaxView.tsx'
import { CardBody, Group, Leader, RuleList, TraitList, WeaponTable } from './parts.tsx'

const TABS = [['cards', 'Wargear cards'], ['vehicle', 'Vehicle cards'], ['weapons', 'Weapons'], ['vehicles', 'Vehicles'], ['rules', 'Rules']] as const

export function WargearPage() {
  const armies = useArmies()
  // Start on the army you were last looking at.
  const [faction, setFaction] = useState(() => (armies.find(a => a.id === lastArmy()) ?? armies[0])?.faction ?? factions[0].id)
  const f = factionById(faction) ?? factions[0]
  const all = useMemo(() => catalog(f), [f])
  const [picked, setTab] = useState<(typeof TABS)[number][0]>('cards')
  const tabs = TABS.filter(([id]) => id !== 'vehicle' || all.cards.some(c => c.deck === 'vehicle'))
  const tab = tabs.some(([id]) => id === picked) ? picked : 'cards'
  const [q, setQ] = useState('')
  const hit = (...text: (string | undefined)[]) => text.join(' ').toLowerCase().includes(q.trim().toLowerCase())
  const deck = all.cards.filter(c => c.deck === (tab === 'cards' ? 'wargear' : 'vehicle') && hit(c.name, c.text)).sort((a, b) => a.name.localeCompare(b.name))
  const kinds = [...new Set(weapons.map(w => w.kind))].map(k => ({ k, ids: weapons.filter(w => w.kind === k && all.weapons.has(w.id) && hit(w.name, ...w.traits)).map(w => w.id) })).filter(x => x.ids.length)
  const fax = datafaxes.filter(d => all.datafaxes.has(d.id) && hit(d.name))
  const ruleIds = rules.filter(r => all.rules.has(r.id) && hit(r.name, r.text)).map(r => r.id)
  const traitNames = Object.keys(traits).filter(t => weapons.some(w => all.weapons.has(w.id) && w.traits.includes(t)) && hit(t, traits[t]))
  const none = (tab === 'cards' || tab === 'vehicle') ? !deck.length : tab === 'weapons' ? !kinds.length : tab === 'vehicles' ? !fax.length : !ruleIds.length && !traitNames.length
  return (
    <><Banner tab="wargear" />
    <main className="page">
      <h1 className="title">Wargear</h1>
      <div className="chips" role="group" aria-label="Army">{factions.map(x => <button key={x.id} aria-pressed={x.id === f.id} onClick={() => setFaction(x.id)}>{x.name}</button>)}</div>
      <div className="chips" role="group" aria-label="Section">{tabs.map(([id, name]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{name}</button>)}</div>
      <input type="search" className="search" aria-label="Search" placeholder="Search by name or effect" value={q} onChange={e => setQ(e.target.value)} />
      {none && <p>Nothing matches “{q}” here.</p>}
      {(tab === 'cards' || tab === 'vehicle') && deck.map(c => <div key={c.id} className="card"><Leader left={c.name} right={c.perWeapon ? `${c.points} per weapon` : c.points} /><CardBody card={c} /></div>)}
      {tab === 'weapons' && kinds.map(({ k, ids }) => <Group key={k} title={k} flat><WeaponTable ids={ids} /></Group>)}
      {tab === 'vehicles' && <>{fax.map(d => <Group key={d.id} title={d.name} flat><DatafaxView fax={d} /></Group>)}<p>{f.datafaxUrl ? <>Damage tables are on the <a href={f.datafaxUrl} target="_blank" rel="noreferrer">2ed1993 datafaxes</a>.</> : 'Damage tables are in your codex.'}</p></>}
      {tab === 'rules' && !none && <Group title="Rules" flat><RuleList ids={ruleIds} /><TraitList names={traitNames} /></Group>}
    </main></>
  )
}
