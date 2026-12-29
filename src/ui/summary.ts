import { weaponName } from '../data/weapons.ts'
import { modelsText, weaponList } from './helpers.ts'
import {
  entryCost, entryName, findUnit, heldCards, isActive, listingName, modelLines, selCount, selAttached, selGroups, selToggle, selWeapons, upgradeLines, armyCost, bandCosts, chosen,
} from '../engine/engine.ts'
import type { Army, Entry, Faction, Unit } from '../engine/types.ts'

const times = (names: string[]) => {
  const n = new Map<string, number>()
  names.forEach(x => n.set(x, (n.get(x) ?? 0) + 1))
  return [...n].map(([name, q]) => (q > 1 ? `${q} × ${name}` : name))
}

/** Only what the player bought, in a few words: for the army list. */
export function bought(f: Faction, u: Unit, e: Entry): string[] {
  const out: string[] = []
  for (const o of u.options) {
    if (!isActive(o, e)) continue
    if (o.type === 'choice') { const c = chosen(o, e); if (c && (c.loadout ? c.name !== u.name : true)) out.push(c.name) }
    if (o.type === 'toggle' && selToggle(e, o.id)) out.push(o.label)
    if (o.type === 'weapons') out.push(...selWeapons(e, o.id).map(weaponName))
    if (o.type === 'group') out.push(...times(selGroups(e, o.id).filter(g => g.length).map(g => g.map(weaponName).join(' and '))))
    if (o.type === 'size') out.push(modelsText(selCount(e, o.id), o.name))
    if (o.type === 'count' && e.sel[o.id]) out.push(`${e.sel[o.id]} × ${o.label}`)
    if (o.type === 'cards') continue
    if (o.type === 'attach') {
      const at = selAttached(e, o.id)
      out.push(...times(at.map(a => {
        const au = findUnit(f, a.unit)
        if (!au) return a.unit
        const inner = bought(f, au, a)
        const lead = inner.length && inner[0].startsWith(au.name.split(' ')[0]) ? inner.shift()! : au.name
        return inner.length ? `${lead} (${inner.join(', ')})` : lead
      })))
    }
  }
  out.push(...heldCards(u, e).filter(h => !h.fixed).map(h => (h.qty > 1 ? `${h.qty} × ${h.card.name}` : h.card.name)))
  return out
}

/** Plain text for messages and forums. */
export function armyText(f: Faction, a: Army): string {
  const spent = bandCosts(f, a.entries)
  const lines = [`${a.name}`, `${f.listName} – ${armyCost(f, a)} / ${a.limit} points`, '']
  const unitLines = (e: Entry, indent: string) => {
    const u = findUnit(f, e.unit)
    if (!u) return
    for (const l of modelLines(u, e)) if (u.datafax === undefined) lines.push(`${indent}${modelsText(l.count, l.name)}: ${weaponList(l.weapons)}`)
    for (const x of upgradeLines(f, u, e)) lines.push(`${indent}${x.text}${x.points ? ` (+${x.points})` : ''}`)
    const cards = heldCards(u, e)
    if (cards.length) lines.push(`${indent}Cards: ${cards.map(h => `${h.qty > 1 ? `${h.qty} × ` : ''}${h.card.name}${h.cost ? ` (${h.cost})` : ''}`).join(', ')}`)
    for (const o of u.options) {
      if (o.type !== 'attach' || !isActive(o, e)) continue
      for (const at of selAttached(e, o.id)) { lines.push(`${indent}+ ${entryName(f, at)} – ${entryCost(f, at)} pts`); unitLines(at, `${indent}   `) }
    }
  }
  for (const b of f.bands) {
    const list = a.entries.filter(e => findUnit(f, e.unit)?.band === b.id)
    if (!list.length) continue
    lines.push(`== ${b.name.toUpperCase()} (${spent[b.id]} pts) ==`)
    for (const e of list) {
      const listing = listingName(f, e)
      lines.push(`${entryName(f, e)}${listing ? ` (${listing})` : ''} – ${entryCost(f, e)} pts`)
      unitLines(e, '  ')
      lines.push('')
    }
  }
  if (a.notes?.trim()) lines.push('Notes:', a.notes.trim())
  return lines.join('\n').trim()
}
