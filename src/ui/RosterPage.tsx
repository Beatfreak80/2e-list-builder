import { useState } from 'react'
import { datafaxById } from '../data/datafaxes.ts'
import { ruleById } from '../data/rules.ts'
import { weaponById } from '../data/weapons.ts'
import {
  armyCost, bandCosts, context, entryCost, findUnit, heldCards, isActive, modelCount, modelLines, phaseOut, profiles, selAttached, unitRules, unitWeapons, upgradeLines, validate, walk,
} from '../engine/engine.ts'
import type { Army, Card, Entry, Faction } from '../engine/types.ts'
import { Banner } from './Banner.tsx'
import { DatafaxView } from './DatafaxView.tsx'
import { armourText, modelsText, pts, weaponList } from './helpers.ts'
import { CardBody, Group, Leader, RuleList, StatTable, TraitList, UnitName, WeaponTable } from './parts.tsx'

function RosterUnit({ f, e }: { f: Faction; e: Entry }) {
  const u = findUnit(f, e.unit)
  if (!u) return <p>Unknown unit: {e.unit}</p>
  const lines = modelLines(u, e)
  const fax = u.datafax ? datafaxById(u.datafax) : undefined
  const ups = upgradeLines(f, u, e)
  const cards = heldCards(u, e)
  return (
    <>
      <StatTable profiles={profiles(u, e)} />
      {!fax && lines.map((l, i) => <p key={i} className="ro-line"><b>{modelsText(l.count, l.name)}:</b> {weaponList(l.weapons)}{l.armour && l.armour !== 'none' ? `. ${armourText(l.armour)}` : ''}.</p>)}
      {ups.map(x => <p key={x.text} className="ro-line"><Leader left={x.text} right={x.points ? `+${x.points}` : ''} /></p>)}
      {cards.map(h => <p key={h.card.id} className="ro-line"><Leader left={<><b>Card:</b> {h.qty > 1 ? `${h.qty} × ` : ''}{h.card.name}</>} right={h.cost ? `+${h.cost}` : 'included'} /></p>)}
      {fax && <DatafaxView fax={fax} />}
      {u.options.flatMap(o => (o.type === 'attach' && isActive(o, e) ? selAttached(e, o.id) : [])).map(a => (
        <div key={a.id} className="ro-attached"><Leader className="unit-name" left={<UnitName f={f} e={a} />} right={pts(entryCost(f, a))} /><RosterUnit f={f} e={a} /></div>
      ))}
    </>
  )
}

export function RosterPage({ army, faction: f }: { army: Army; faction: Faction }) {
  const [reference, setReference] = useState(true)
  const ctx = context(army, f)
  const errors = validate(ctx).filter(i => i.level === 'error').length
  const phase = phaseOut(ctx)
  const spent = bandCosts(f, army.entries)
  const all = walk(ctx)
  const weapons = [...new Set(all.flatMap(w => unitWeapons(w.unit, w.entry)))]
  const cards = [...new Map(all.flatMap(w => heldCards(w.unit, w.entry)).map(h => [h.card.id, h.card])).values()]
  const deck = (d: Card['deck'], title: string) => {
    const list = cards.filter(c => c.deck === d)
    return list.length > 0 && <Group title={title}><div className="ro-cards">{list.map(c => <div key={c.id} className="card"><Leader left={c.name} right={c.points} /><CardBody card={c} /></div>)}</div></Group>
  }
  return (
    <><Banner tab="roster" army={army} faction={f} />
    <main className="page roster">
      <div className="row no-print">
        <button className="solid" onClick={() => window.print()}>Print or save as PDF</button>
        <label className="check"><input type="checkbox" checked={reference} onChange={e => setReference(e.target.checked)} />Include weapons and rules</label>
      </div>
      {errors > 0 && <p className="notice no-print"><b>{errors} to fix.</b> This list doesn’t meet every army rule yet. <a href={`#/army/${army.id}`}>See the army list</a></p>}
      <h1 className="title">{army.name}</h1>
      <p className="lede">{f.listName}</p>
      <p className="ro-totals"><b>{armyCost(f, army)} of {army.limit} points.</b> {f.bands.filter(b => spent[b.id]).map(b => `${b.name} ${spent[b.id]}`).join(', ')}. {army.entries.reduce((n, e) => n + modelCount(f, e), 0)} models. Strategy rating {f.strategy(ctx)}.{phase && ` Phases out with ${phase.at} or fewer of its ${phase.of} Necrons left.`}</p>
      {f.bands.map(b => {
        const list = army.entries.filter(e => findUnit(f, e.unit)?.band === b.id)
        return list.length > 0 && (
          <Group key={b.id} title={b.name}>
            <div className="ro-units">
              {list.map(e => {
                const u = findUnit(f, e.unit)!
                return (
                  <article key={e.id} className="ro-unit">
                    <h3><Leader className="unit-name" left={<UnitName f={f} e={e} />} right={pts(entryCost(f, e))} /></h3>
                    <RosterUnit f={f} e={e} />
                    <p className="ro-rules">{unitRules(u, e).length > 0 && <RuleNames ids={unitRules(u, e)} />}</p>
                  </article>
                )
              })}
            </div>
          </Group>
        )
      })}
      {army.notes?.trim() && <Group title="Notes" flat><p className="notes">{army.notes}</p></Group>}
      {reference && (
        <div className="ro-ref">
          <Group title="Weapons" flat><WeaponTable ids={weapons} /></Group>
          {deck('wargear', 'Wargear cards')}
          {deck('vehicle', 'Vehicle cards')}
          <Group title="Rules" flat><div className="cols"><RuleList ids={[...new Set([...(f.rules ?? []), ...all.flatMap(w => unitRules(w.unit, w.entry))])]} /><TraitList names={[...new Set(weapons.flatMap(w => weaponById(w)?.traits ?? []))]} /></div></Group>
        </div>
      )}
    </main></>
  )
}

function RuleNames({ ids }: { ids: string[] }) { return <><b>Rules:</b> {ids.map(ruleName).join(', ')}.</> }
const ruleName = (id: string) => ruleById(id)?.name ?? id
