import { Fragment, useState, type ReactNode } from 'react'
import { cards as allCards } from '../data/cards.ts'
import { datafaxById } from '../data/datafaxes.ts'
import { ruleById } from '../data/rules.ts'
import { weaponName } from '../data/weapons.ts'
import {
  choiceCost, cardBlock, cardById, cardInArmy, cardLimit, chosen, cloneEntry, context, createEntry, entryCost, entryName, findUnit, freeModels, heldCards, listPrice, modelLines, optionCost,
  profiles, selAttached, selCards, selCount, selGroups, selToggle, selWeapons, unitRules, unitWeapons, validate, visibleOptions, walk,
} from '../engine/engine.ts'
import type { Army, CardsOption, Entry, Faction, Selection, Unit, UnitOption } from '../engine/types.ts'
import { updateArmy, updateEntry } from '../state/store.ts'
import { DatafaxView } from './DatafaxView.tsx'
import { Banner, DrillBanner } from './Banner.tsx'
import { swap, up } from './nav.ts'
import { removeUnit } from './removeUnit.ts'
import { armourText, modelsText, pts, toast, weaponLine, weaponList } from './helpers.ts'
import { CardBody, Group, Leader, PickRow, RuleList, Sheet, StatTable, Stepper, UnitName, WeaponTable } from './parts.tsx'

const plus = (n: number) => (n ? `+${n}` : 'Free')

export function UnitPage({ army, faction: f, entryId }: { army: Army; faction: Faction; entryId: string }) {
  const entry = army.entries.find(e => e.id === entryId)
  const u = entry && findUnit(f, entry.unit)
  const remove = () => {
    removeUnit(army, f, entryId)
    up(`army/${army.id}`)
  }
  if (!entry) return <><Banner tab="army" army={army} faction={f} /><main className="page"><p>This unit is no longer in the army.</p><a className="back" href={`#/army/${army.id}`}>Back to army</a></main></>
  if (!u) return <><Banner tab="army" army={army} faction={f} /><main className="page"><p>This version of the app doesn’t know the unit “{entry.unit}”.</p><button className="danger" onClick={remove}>Remove it</button></main></>
  const issues = validate(context(army, f)).filter(i => i.entry === entry.id)
  const set = (e: Entry) => updateEntry(army.id, e)
  return (
    <div className="drill">
      <DrillBanner army={army} faction={f} kind={f.bands.find(b => b.id === u.band)?.name ?? ''}
        title={<Leader left={<UnitName f={f} e={entry} />} right={pts(entryCost(f, entry))} />} />
      <main className="page">
        {issues.map((i, n) => <p key={n} className="notice"><b>{i.level === 'error' ? 'To fix.' : 'Check.'}</b> {i.text}{i.ref && <small> {i.ref}</small>}</p>)}
        <div className="unit-sheet">
          <EntryEditor army={army} f={f} u={u} entry={entry} onChange={set} />
          <label className="rename">Your name for this unit<input value={entry.name ?? ''} placeholder={u.name} maxLength={80} onChange={e => set({ ...entry, name: e.target.value })} /></label>
        </div>
        <div className="row">
          <button onClick={() => {
            const copy = cloneEntry(entry)
            const at = army.entries.findIndex(e => e.id === entryId)
            updateArmy(army.id, a => ({ ...a, entries: a.entries.toSpliced(at + 1, 0, copy) }))
            swap(`army/${army.id}/unit/${copy.id}`)
            toast('Copied. You’re editing the copy.')
          }}>Copy unit</button>
          <button className="danger" onClick={remove}>Remove unit</button>
        </div>
        <button className="solid big" onClick={() => up(`army/${army.id}`)}>Done, back to the army list</button>
      </main>
    </div>
  )
}

interface EditorProps { army: Army; f: Faction; u: Unit; entry: Entry; onChange: (e: Entry) => void }

/** The headings a unit's options are sorted under, so weapons, upgrades and cards don't run together. */
const SECTIONS: [string, (o: UnitOption) => boolean][] = [
  ['Squad', o => o.type === 'size'],
  ['Leader', o => o.type === 'choice' && !!o.required && !o.noDefault],
  ['Weapons', o => o.type === 'weapons' || o.type === 'group' || (o.type === 'choice' && o.choices.some(c => c.weapons?.length))],
  ['Upgrades', o => o.type !== 'cards' && o.type !== 'attach'],
  ['Cards', o => o.type === 'cards'],
]

/** Stats, equipment and options for one unit. Attached units are another of these, in a single box. */
function EntryEditor({ head, nested, ...p }: EditorProps & { head?: ReactNode; nested?: ReactNode }) {
  const { army, u, entry } = p
  const lines = modelLines(u, entry)
  const fax = u.datafax ? datafaxById(u.datafax) : undefined
  const options = visibleOptions(u, entry, army.extras)
  const fixed = heldCards(u, entry).filter(h => h.fixed)
  const rules = unitRules(u, entry)
  const weapons = unitWeapons(u, entry)
  const armours = [...new Set(lines.map(l => l.armour))]
  const rest = options.filter(o => o.type !== 'attach')
  const field = (o: UnitOption) => <OptionField key={`${o.id}-${options.indexOf(o)}`} {...p} o={o} />
  const sections = SECTIONS.map(([title], i) => ({ title, list: rest.filter(o => SECTIONS.findIndex(s => s[1](o)) === i) })).filter(s => s.list.length)
  const reference = <>
    {weapons.length > 0 && <details className="ref"><summary>Weapon profiles</summary><WeaponTable ids={weapons} /></details>}
    {rules.length > 0 && <details className="ref"><summary>Special rules</summary><RuleList ids={rules} /></details>}
  </>
  const own = fixed.length > 0 && <div className="fixed-cards">{fixed.map(h => <div key={h.card.id} className="card"><Leader left={h.card.name} right={h.cost ? plus(h.cost) : 'Included'} /><CardBody card={h.card} /></div>)}</div>
  const about = (
    <>
      {!nested && <p className="blurb">{u.blurb} <small>{u.source}</small></p>}
      <StatTable profiles={profiles(u, entry)} />
      {!fax && lines.length > 0 && (
        <dl className="spec">
          <dt>Weapons</dt>
          <dd>{lines.map((l, i) => <p key={i}><b>{modelsText(l.count, l.name)}.</b> {weaponList(l.weapons)}.</p>)}</dd>
          <dt>Armour</dt>
          <dd>{armours.map(a => <p key={a ?? '-'}>{armours.length > 1 && <b>{[...new Set(lines.filter(l => l.armour === a && l.name !== 'Weapons team').map(l => l.name))].join(', ')}. </b>}{armourText(a)}</p>)}</dd>
        </dl>
      )}
      {fax && <DatafaxView fax={fax} />}
    </>
  )
  if (nested) return <section className="group flat attached">{head}<div className="group-b">{about}{rest.map(field)}{own}{reference}{nested}</div></section>
  return (
    <>
      <section className="about">{about}{reference}</section>
      {sections.map(s => <Group key={s.title} title={s.title === 'Leader' ? s.list.map(o => o.label).join(', ') : s.title}>{s.list.map(field)}</Group>)}
      {own && <Group title={fixed.some(h => h.cost) ? 'Required cards' : 'Included cards'}>{own}</Group>}
      {options.filter(o => o.type === 'attach').map(field)}
    </>
  )
}

function OptionField({ o, ...p }: EditorProps & { o: UnitOption }) {
  const [open, setOpen] = useState<number | null>(null)
  const { f, u, entry, onChange, army } = p
  const put = (v: Selection | undefined) => {
    const sel = { ...entry.sel }
    if (v === undefined) delete sel[o.id]; else sel[o.id] = v
    onChange({ ...entry, sel })
  }
  const cost = optionCost(f, o, entry)
  const help = o.help && <small className="opt-help">{o.help}</small>

  switch (o.type) {
    case 'choice': {
      const now = chosen(o, entry)
      if (o.required && !o.noDefault) return (
        <fieldset className="opt-block" role="radiogroup">
          <legend>{o.label}</legend>
          {o.choices.map(c => <PickRow key={c.id} radio on={now?.id === c.id} name={c.name} price={choiceCost(c)} detail={c.note} onPick={() => put(c.id)} />)}
        </fieldset>
      )
      return (
        <>
          <button className={`opt ${now ? 'set' : ''}`} onClick={() => setOpen(0)}><span className="opt-label">{o.label}</span><Leader left={now?.name ?? (o.required ? <b className="bad">Choose one</b> : 'None')} right={cost ? plus(cost) : ''} /></button>
          {open !== null && (
            <Sheet title={o.label} sub={o.help} onClose={() => setOpen(null)}>
              {close => (
                <div role="radiogroup">
                  {!o.required && <PickRow radio on={!now} name="None" price="" onPick={() => { put(undefined); close() }} />}
                  {o.choices.map(c => <PickRow key={c.id} radio on={now?.id === c.id} name={c.name} price={choiceCost(c)} detail={c.note ?? c.rules?.map(r => ruleById(r)?.text).join(' ')} onPick={() => { put(c.id); close() }} />)}
                </div>
              )}
            </Sheet>
          )}
        </>
      )
    }
    case 'toggle':
      return <div className="opt-tick"><PickRow on={selToggle(entry, o.id)} name={o.label} price={plus(o.points)} detail={o.help ?? (o.rule && ruleById(o.rule)?.text)} onPick={() => put(selToggle(entry, o.id) ? undefined : true)} /></div>
    case 'size':
      return <div className="opt static set"><span className="opt-label">{o.label} ({o.min} to {o.max}, {o.points} points each)</span><Leader left={<Stepper label={o.label} value={selCount(entry, o.id)} min={o.min} max={o.max} onChange={n => put(n)} />} right={cost} />{help}</div>
    case 'count':
      return <div className={`opt static ${cost ? 'set' : ''}`}><span className="opt-label">{o.label}</span><Leader left={<Stepper label={o.label} value={selCount(entry, o.id)} max={o.max} onChange={n => put(n || undefined)} />} right={cost ? plus(cost) : `${o.points} each`} />{help}</div>
    case 'weapons': {
      const have = selWeapons(entry, o.id)
      return (
        <>
          <button className={`opt ${have.length ? 'set' : ''}`} onClick={() => setOpen(0)}><span className="opt-label">{o.label}</span><Leader left={have.length ? weaponList(have) : 'Nothing extra'} right={cost ? plus(cost) : ''} /></button>
          {open !== null && (
            <Sheet title={o.label} sub="Take as many as you like. These are added to the standard weapons." onClose={() => setOpen(null)}>
              {() => o.lists.map(l => (
                <section key={l}><h3>{f.lists[l].name}</h3>
                  {f.lists[l].items.map(i => <PickRow key={i.weapon} on={have.includes(i.weapon)} name={weaponName(i.weapon)} price={i.points} detail={weaponLine(i.weapon)} onPick={() => put(have.includes(i.weapon) ? have.filter(w => w !== i.weapon) : [...have, i.weapon])} />)}
                </section>
              ))}
            </Sheet>
          )}
        </>
      )
    }
    case 'group': {
      const groups = selGroups(entry, o.id)
      const canAdd = groups.length < o.max && freeModels(u, entry, o.who) >= o.models
      const at = open ?? 0
      const have = groups[at] ?? []
      const save = (g: string[]) => put(g.length ? (at < groups.length ? groups.map((x, i) => (i === at ? g : x)) : [...groups, g]) : groups.filter((_, i) => i !== at))
      return (
        <>
          {groups.map((g, i) => (
            <button key={i} className="opt set" onClick={() => setOpen(i)}><span className="opt-label">{o.label}{o.max > 1 && ` ${i + 1}`}</span><Leader left={weaponList(g)} right={plus(g.reduce((n, w) => n + listPrice(f, o.lists, w), 0))} /></button>
          ))}
          {canAdd && <button className="opt add-opt" onClick={() => setOpen(groups.length)}><Leader left={`Add ${groups.length ? 'another ' : ''}${o.label[0].toLowerCase()}${o.label.slice(1)}`} right="" />{groups.length < (o.min ?? 0) && <b className="bad">Choose a weapon ({groups.length} of {o.min})</b>}</button>}
          {open !== null && (
            <Sheet title={o.label} sub={o.help} onClose={() => setOpen(null)}>
              {close => (
                <>
                  {o.lists.map(l => {
                    const list = f.lists[l]
                    return (
                      <section key={l}><h3>{list.name}</h3>
                        {list.items.map(i => (
                          <PickRow key={i.weapon} radio={list.single} on={have.includes(i.weapon)} name={weaponName(i.weapon)} price={i.points} detail={weaponLine(i.weapon)} onPick={() => {
                            if (!o.multi) { save([i.weapon]); close(); return }
                            const rest = list.single ? have.filter(w => !list.items.some(x => x.weapon === w)) : have.filter(w => w !== i.weapon)
                            save(have.includes(i.weapon) ? have.filter(w => w !== i.weapon) : [...rest, i.weapon])
                          }} />
                        ))}
                      </section>
                    )
                  })}
                  {have.length > 0 && <button className="danger big" onClick={() => { save([]); close() }}>Remove</button>}
                </>
              )}
            </Sheet>
          )}
        </>
      )
    }
    case 'cards': {
      const held = Object.entries(selCards(entry, o.id))
      const n = held.reduce((a, [, q]) => a + q, 0)
      return (
        <>
          <button className={`opt ${held.length ? 'set' : ''}`} onClick={() => setOpen(0)}>
            <span className="opt-label">{o.label}{o.max !== undefined && ` (${n} of ${o.max})`}</span>
            <Leader left={held.length ? held.map(([id, q]) => `${q > 1 ? `${q} × ` : ''}${cardById(id)?.name ?? id}`).join(', ') : 'None'} right={cost ? plus(cost) : ''} />
          </button>
          {open !== null && <CardSheet {...p} o={o} army={army} put={put} onClose={() => setOpen(null)} />}
        </>
      )
    }
    case 'attach': {
      const list = selAttached(entry, o.id)
      const au = findUnit(f, o.unit)
      if (!au) return null
      const taken = au.max !== undefined && !list.length && walk(context(army, f)).filter(w => w.unit.id === au.id).length >= au.max
      const base = entryCost(f, createEntry(f, o.unit))
      const setList = (l: Entry[]) => put(l.length ? l : undefined)
      return (
        <>
          {list.map((a, i) => (
            <EntryEditor key={a.id} army={army} f={f} u={au} entry={a} onChange={e => setList(list.map(x => (x.id === a.id ? e : x)))}
              head={<h2 className="bar unit-title"><Leader left={`${au.name}${o.max > 1 ? ` ${i + 1}` : ''}`} right={pts(entryCost(f, a))} /></h2>}
              nested={list.length > (o.min ?? 0) ? <button className="danger" onClick={() => setList(list.filter(x => x.id !== a.id))}>Remove {au.name}</button> : <></>} />
          ))}
          {list.length < o.max && (
            <button className="opt add-opt" disabled={taken} onClick={() => setList([...list, createEntry(f, o.unit)])}>
              <Leader left={list.length ? `Add another ${o.label}` : `Add ${o.label}`} right={taken ? 'Already in the army' : `+${base}`} />{help}
            </button>
          )}
        </>
      )
    }
  }
}

function CardSheet({ o, army, f, u, entry, put, onClose }: EditorProps & { o: CardsOption; put: (v: Selection | undefined) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const held = selCards(entry, o.id)
  const n = Object.values(held).reduce((a, b) => a + b, 0)
  const elsewhere = new Map<string, string>()
  if (o.deck === 'wargear' && (f.rarityLimits || army.cardRule === 'once')) {
    for (const w of walk(context(army, f))) if (w.entry.id !== entry.id) for (const h of heldCards(w.unit, w.entry)) if (!f.rarityLimits || h.card.rarity !== 'Uncommon') elsewhere.set(h.card.id, entryName(f, w.entry))
  }
  const list = allCards
    .filter(c => c.deck === o.deck && cardInArmy(f, c) && !c.bearer && (!q || `${c.name} ${c.text}`.toLowerCase().includes(q.toLowerCase())))
    .map(c => ({ c, why: cardBlock(f, c, o, u, entry) ?? (elsewhere.has(c.id) ? `Already carried in ${elsewhere.get(c.id)}` : o.max !== undefined && n >= o.max && !held[c.id] ? `Limit of ${o.max} reached` : null) }))
    // Cards this model can never use would only be clutter.
    .filter(({ c, why }) => held[c.id] || !why || !/only$|^Only|^Not for/.test(why))
    .sort((a, b) => a.c.name.localeCompare(b.c.name))
  const setQty = (id: string, qty: number) => { const next = { ...held }; if (qty) next[id] = qty; else delete next[id]; put(Object.keys(next).length ? next : undefined) }
  return (
    <Sheet title={o.label} onClose={onClose} sub={<>
      {o.max !== undefined ? <b>{n} of {o.max} chosen</b> : o.help}
      <input type="search" aria-label="Search cards" placeholder="Search cards" value={q} onChange={e => setQ(e.target.value)} />
    </>}>
      {() => (
        <>
          {list.map(({ c, why }) => {
            const limit = cardLimit(c, u, entry)
            return (
              <Fragment key={c.id}>
                <PickRow on={!!held[c.id]} name={c.name} price={c.perWeapon ? `${c.points} each` : c.points} disabled={why} onPick={() => setQty(c.id, held[c.id] ? 0 : 1)}
                  detail={<>{c.text}<em>{[c.rarity, c.oneUse && 'One use', c.source].filter(Boolean).join(' · ')}</em></>}>
                  {c.perWeapon && held[c.id] && limit > 1 ? <Stepper label={`${c.name} weapons`} value={held[c.id]} min={1} max={limit} onChange={x => setQty(c.id, x)} /> : null}
                </PickRow>
              </Fragment>
            )
          })}
          {!list.length && <p>No cards match “{q}”.</p>}
        </>
      )}
    </Sheet>
  )
}
