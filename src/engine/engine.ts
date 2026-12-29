import { cards } from '../data/cards.ts'
import { weaponById } from '../data/weapons.ts'
import type {
  Army, ArmyContext, Card, CardsOption, ChoiceOption, Entry, Faction, Issue,
  Loadout, Profile, Selection, Unit, UnitOption,
} from './types.ts'

export const newId = () => Math.random().toString(36).slice(2, 10)

export const findUnit = (f: Faction, id: string) => f.units.find(u => u.id === id)
export const cardById = (id: string): Card | undefined => cards.find(c => c.id === id)

export function context(army: Army, faction: Faction): ArmyContext {
  return { army, faction, unit: id => findUnit(faction, id) }
}

// ---- Reading selections ----

const asArray = <T>(v: Selection | undefined): T[] => (Array.isArray(v) ? (v as T[]) : [])
export const selChoice = (e: Entry, id: string) => (typeof e.sel[id] === 'string' ? (e.sel[id] as string) : '')
export const selToggle = (e: Entry, id: string) => e.sel[id] === true
export const selCount = (e: Entry, id: string) => (typeof e.sel[id] === 'number' ? (e.sel[id] as number) : 0)
export const selWeapons = (e: Entry, id: string) => asArray<string>(e.sel[id])
export const selGroups = (e: Entry, id: string) => asArray<string[]>(e.sel[id])
export const selAttached = (e: Entry, id: string) => asArray<Entry>(e.sel[id])
export function selCards(e: Entry, id: string): Record<string, number> {
  const v = e.sel[id]
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
}

export function isActive(o: UnitOption, e: Entry): boolean {
  if (!o.when) return true
  return o.when.in.includes(selToggle(e, o.when.option) ? 'on' : selChoice(e, o.when.option))
}

/** Options on offer for this entry. Extras stay visible while something is still chosen, so they can be removed. */
export function visibleOptions(u: Unit, e: Entry, extras: boolean): UnitOption[] {
  return u.options.filter(o => isActive(o, e) && (!o.extra || extras || hasSelection(o, e)))
}

export function hasSelection(o: UnitOption, e: Entry): boolean {
  const v = e.sel[o.id]
  if (v === undefined || v === '' || v === false || v === 0) return false
  if (Array.isArray(v)) return v.length > 0
  return typeof v === 'object' ? Object.keys(v).length > 0 : true
}

// ---- Creating entries ----

export function createEntry(f: Faction, unitId: string): Entry {
  const u = findUnit(f, unitId)
  const e: Entry = { id: newId(), unit: unitId, sel: {} }
  for (const o of u?.options ?? []) {
    if (o.type === 'choice' && o.required && !o.noDefault) e.sel[o.id] = o.choices[0].id
    if (o.type === 'size') e.sel[o.id] = o.min
    if (o.type === 'attach' && o.min) e.sel[o.id] = Array.from({ length: o.min }, () => createEntry(f, o.unit))
  }
  return e
}

export function cloneEntry(e: Entry): Entry {
  const sel: Entry['sel'] = {}
  for (const [k, v] of Object.entries(e.sel)) {
    const attached = Array.isArray(v) && v.length > 0 && typeof v[0] === 'object' && !Array.isArray(v[0])
    sel[k] = attached ? (v as Entry[]).map(cloneEntry) : structuredClone(v)
  }
  return { ...e, id: newId(), sel }
}

// ---- Points ----

export function listPrice(f: Faction, lists: string[], weapon: string): number {
  for (const l of lists) {
    const item = f.lists[l]?.items.find(i => i.weapon === weapon)
    if (item) return item.points
  }
  return 0
}

/** A price plus the cards that have to be carried with it. */
const withCards = (points: number, ids: string[] = []) => ids.reduce((n, id) => n + (cardById(id)?.points ?? 0), points)
export const choiceCost = (c?: ChoiceOption['choices'][number]) => (c ? withCards(c.points, c.cards) : 0)

export function optionCost(f: Faction, o: UnitOption, e: Entry): number {
  switch (o.type) {
    case 'choice': return choiceCost(chosen(o, e))
    case 'toggle': return selToggle(e, o.id) ? o.points : 0
    case 'count': case 'size': return selCount(e, o.id) * o.points
    case 'weapons': return selWeapons(e, o.id).reduce((n, w) => n + listPrice(f, o.lists, w), 0)
    case 'group': return selGroups(e, o.id).flat().reduce((n, w) => n + listPrice(f, o.lists, w), 0)
    case 'cards': return Object.entries(selCards(e, o.id)).reduce((n, [id, q]) => n + (cardById(id)?.points ?? 0) * q, 0)
    case 'attach': return selAttached(e, o.id).reduce((n, a) => n + entryCost(f, a), 0)
  }
}

/** A unit before any options: its listed cost plus the cards it has to carry. */
const baseCost = (u: Unit) => withCards(u.points, u.fixedCards)

/** Full cost of an entry, including anything attached to it. */
export function entryCost(f: Faction, e: Entry): number {
  const u = findUnit(f, e.unit)
  if (!u) return 0
  return baseCost(u) + u.options.filter(o => isActive(o, e)).reduce((n, o) => n + optionCost(f, o, e), 0)
}

/** Points per band. An attached unit spends from its parent's band unless it says otherwise. */
export function bandCosts(f: Faction, entries: Entry[]): Record<string, number> {
  const out: Record<string, number> = Object.fromEntries(f.bands.map(b => [b.id, 0]))
  const add = (e: Entry, parentBand?: string) => {
    const u = findUnit(f, e.unit)
    if (!u) return
    const band = parentBand && !u.ownBand ? parentBand : u.band
    let own = baseCost(u)
    for (const o of u.options) {
      if (!isActive(o, e)) continue
      if (o.type === 'attach') selAttached(e, o.id).forEach(a => add(a, band))
      else own += optionCost(f, o, e)
    }
    out[band] = (out[band] ?? 0) + own
  }
  entries.forEach(e => add(e))
  return out
}

export const armyCost = (f: Faction, a: Army) => a.entries.reduce((n, e) => n + entryCost(f, e), 0)

// ---- Walking the army ----

export interface Walked { entry: Entry; unit: Unit; root: Entry; parent?: Entry }

/** Every entry, including attached ones, with the top-level entry it belongs to. */
export function walk(ctx: ArmyContext): Walked[] {
  const out: Walked[] = []
  const visit = (entry: Entry, root: Entry, parent?: Entry) => {
    const unit = ctx.unit(entry.unit)
    if (!unit) return
    out.push({ entry, unit, root, parent })
    for (const o of unit.options) if (o.type === 'attach' && isActive(o, entry)) selAttached(entry, o.id).forEach(a => visit(a, root, entry))
  }
  ctx.army.entries.forEach(e => visit(e, e))
  return out
}

export const entryName = (f: Faction, e: Entry) => e.name?.trim() || findUnit(f, e.unit)?.name || 'Unknown unit'

/** The unit's name in the army list, when the player has called it something else. */
export function listingName(f: Faction, e: Entry): string | undefined {
  const name = findUnit(f, e.unit)?.name
  return name === entryName(f, e) ? undefined : name
}

// ---- What the unit ends up carrying ----

export interface ModelLine { who: string; name: string; count: number; weapons: string[]; armour?: string; notes: string[] }

export function chosen(o: ChoiceOption, e: Entry) { return o.choices.find(c => c.id === selChoice(e, o.id)) }

function baseLoadouts(u: Unit, e: Entry): Loadout[] {
  const fromChoices = u.options.flatMap(o => (o.type === 'choice' && isActive(o, e) ? [chosen(o, e)?.loadout] : [])).filter(x => !!x)
  const size = u.options.find(o => o.type === 'size')
  return [...fromChoices, ...u.loadout.map(l => (size && l.who === size.who ? { ...l, count: selCount(e, size.id) } : l))]
}

export function profiles(u: Unit, e: Entry): Profile[] {
  const fromChoices = u.options.flatMap(o => (o.type === 'choice' && isActive(o, e) ? [chosen(o, e)?.profile] : [])).filter(x => !!x)
  return [...fromChoices, ...u.profiles]
}

export function modelLines(u: Unit, e: Entry): ModelLine[] {
  const lines: ModelLine[] = baseLoadouts(u, e).map(l => ({ who: l.who, name: l.name, count: l.count, weapons: [...l.weapons], armour: l.armour, notes: [] }))
  const base = new Map(lines.map(l => [l.who, l]))
  const split: ModelLine[] = []
  for (const o of u.options) {
    if (!isActive(o, e)) continue
    if (o.type === 'weapons') base.get(o.who)?.weapons.push(...selWeapons(e, o.id))
    if (o.type === 'toggle' && selToggle(e, o.id) && o.weapons) {
      for (const l of [...lines, ...split]) if (!o.who || l.who === o.who) l.weapons.push(...o.weapons)
    }
    if (o.type === 'group') {
      const from = base.get(o.who)
      for (const g of selGroups(e, o.id)) {
        if (!g.length || !from) continue
        from.count -= o.models
        split.push({
          who: o.who, name: o.groupName, count: o.models, armour: from.armour, notes: [],
          weapons: [...g, ...from.weapons.filter(w => w !== o.replaces)],
        })
      }
    }
  }
  // Merge identical specialists ("2 × Guardsman with meltagun").
  const merged: ModelLine[] = []
  for (const l of [...lines, ...split]) {
    if (l.count <= 0) continue
    const twin = merged.find(m => m.name === l.name && m.weapons.join() === l.weapons.join())
    if (twin && split.includes(l)) twin.count += l.count
    else merged.push(l)
  }
  return merged
}

export function modelCount(f: Faction, e: Entry): number {
  const u = findUnit(f, e.unit)
  if (!u) return 0
  return u.models + u.options.reduce((n, o) => (o.type === 'size' ? n + selCount(e, o.id) : o.type === 'attach' && isActive(o, e) ? n + selAttached(e, o.id).reduce((m, a) => m + modelCount(f, a), 0) : n), 0)
}

/** Models of a type still free to be put in a team or given a special weapon. */
export function freeModels(u: Unit, e: Entry, who: string): number {
  const have = baseLoadouts(u, e).find(l => l.who === who)?.count ?? 0
  const used = u.options.reduce((n, o) => (o.type === 'group' && o.who === who && isActive(o, e) ? n + selGroups(e, o.id).length * o.models : n), 0)
  return have - used
}

/** Upgrades worth printing that are not weapons: veteran ability, comm-link, mesh armour... */
export function upgradeLines(f: Faction, u: Unit, e: Entry): { text: string; points: number; rules: string[] }[] {
  const out: { text: string; points: number; rules: string[] }[] = []
  for (const o of u.options) {
    if (!isActive(o, e) || !hasSelection(o, e)) continue
    if (o.type === 'choice') {
      const c = chosen(o, e)
      if (c && !c.loadout) out.push({ text: `${o.label}: ${c.name}`, points: c.points, rules: c.rules ?? [] })
    }
    if (o.type === 'toggle') out.push({ text: o.label, points: o.points, rules: o.rule ? [o.rule] : [] })
    // Vehicle squadrons show a datafax in place of model lines, so say how many there are.
    if (o.type === 'size' && u.datafax) out.push({ text: `${selCount(e, o.id)} ${selCount(e, o.id) === 1 ? o.name : `${o.name}s`}`, points: 0, rules: [] })
    if (o.type === 'count') out.push({ text: `${selCount(e, o.id)} × ${o.label}`, points: optionCost(f, o, e), rules: [] })
  }
  return out
}

export function unitRules(u: Unit, e: Entry): string[] {
  const picked = u.options.flatMap(o => {
    if (!isActive(o, e)) return []
    if (o.type === 'choice') return chosen(o, e)?.rules ?? []
    if (o.type === 'toggle' && selToggle(e, o.id) && o.rule) return [o.rule]
    return []
  })
  return [...new Set([...u.rules, ...picked])]
}

/** `fixed` cards come with the character and can't be removed. `cost` is 0 when the character's price covers the card. */
export interface HeldCard { card: Card; qty: number; fixed: boolean; cost: number }

export function heldCards(u: Unit, e: Entry): HeldCard[] {
  const choices = u.options.flatMap(o => (o.type === 'choice' && isActive(o, e) ? chosen(o, e) ?? [] : []))
  const picked = u.options.flatMap(o => (o.type === 'cards' && isActive(o, e) ? Object.entries(selCards(e, o.id)) : []))
  const held = (id: string, qty: number, fixed: boolean, included = false) => {
    const card = cardById(id)
    return card ? [{ card, qty, fixed, cost: included ? 0 : card.points * qty }] : []
  }
  return [
    ...(u.fixedCards ?? []).flatMap(id => held(id, 1, true)),
    ...choices.flatMap(c => (c.cards ?? []).flatMap(id => held(id, 1, true))),
    ...choices.flatMap(c => (c.includedCards ?? []).flatMap(id => held(id, 1, true, true))),
    ...picked.flatMap(([id, qty]) => held(id, qty, false)),
  ]
}

/** All weapon ids a unit can use, for the reference tables. */
export function unitWeapons(u: Unit, e: Entry): string[] {
  const held = heldCards(u, e).flatMap(h => (h.card.weapon ? [h.card.weapon] : []))
  const fitted = u.options.flatMap(o => (o.type === 'choice' && isActive(o, e) ? chosen(o, e)?.weapons ?? [] : []))
  return [...new Set([...modelLines(u, e).flatMap(l => l.weapons), ...fitted, ...held])].filter(w => weaponById(w))
}

// ---- Cards ----

/** Weapons fitted to a vehicle, including the ones its options add. */
function weaponsOn(u: Unit, e: Entry): string[] {
  return [...u.loadout.flatMap(l => l.weapons), ...u.options.flatMap(o => (o.type === 'choice' && isActive(o, e) ? chosen(o, e)?.weapons ?? [] : []))]
}

/** How many of a per-weapon card this vehicle can use. */
export function cardLimit(c: Card, u: Unit, e: Entry): number {
  if (!c.perWeapon) return 1
  if (!c.needsWeapon) return 2
  return weaponsOn(u, e).filter(w => c.needsWeapon!.includes(w)).length
}

export const cardInArmy = (f: Faction, c: Card) => !c.armies || c.armies.includes(f.id)

/** Why a card can't go on this model, or null if it can. */
export function cardBlock(f: Faction, c: Card, o: CardsOption, u: Unit, e: Entry): string | null {
  if (c.deck !== o.deck) return 'Wrong deck'
  if (!cardInArmy(f, c)) return 'Not for this army'
  if (c.onlyFor && !c.onlyFor.units.includes(u.id)) return `${c.onlyFor.name} only`
  if (c.bearer) return `${c.bearer} only`
  const tags = u.tags ?? []
  if (c.psykerOnly && !tags.includes('psyker')) return 'Psykers only'
  const bad = c.notTags?.find(t => tags.includes(t))
  if (bad) return `Not for a vehicle that is ${bad === 'walker' ? 'a walker' : bad === 'exposed' ? 'crewed in the open' : `a ${bad}`}`
  const missing = c.needsTags?.find(t => !tags.includes(t))
  if (missing) return `Only for a ${missing}`
  const held = heldCards(u, e).filter(h => h.card.id !== c.id)
  if (c.deck === 'vehicle' && c.needsWeapon && !weaponsOn(u, e).some(w => c.needsWeapon!.includes(w))) return `Needs a ${c.needsWeapon.map(w => weaponById(w)?.name).join(' or ')}`
  if (c.deck === 'wargear' && c.needsWeapon && !unitCharacterWeapons(u, e, o).some(w => c.needsWeapon!.includes(w))) return `Needs a ${c.needsWeapon.map(w => weaponById(w)?.name).join(' or ')}`
  if (c.rarity === 'Unique' && held.some(h => !h.fixed && h.card.rarity === 'Unique')) return 'One Unique card per model'
  if (c.field && held.some(h => h.card.field)) return 'One energy field per model'
  const clash = held.find(h => c.notWith?.includes(h.card.id) || h.card.notWith?.includes(c.id))
  if (clash) return `Not with ${clash.card.name}`
  return null
}

function unitCharacterWeapons(u: Unit, e: Entry, o: CardsOption): string[] {
  const line = modelLines(u, e).find(l => l.who === o.who)
  return [...(line?.weapons ?? []), ...heldCards(u, e).flatMap(h => (h.card.weapon ? [h.card.weapon] : []))]
}

// ---- Validation ----

export function validate(ctx: ArmyContext): Issue[] {
  const { army, faction: f } = ctx
  const issues: Issue[] = []
  const total = armyCost(f, army)
  if (total > army.limit) issues.push({ level: 'error', text: `Army is ${total - army.limit} points over the ${army.limit} limit.` })

  const spent = bandCosts(f, army.entries)
  for (const b of f.bands) {
    const pts = spent[b.id] ?? 0
    const max = b.maxPct === undefined ? Infinity : Math.floor((army.limit * b.maxPct) / 100)
    const min = b.minPct === undefined ? 0 : Math.ceil((army.limit * b.minPct) / 100)
    if (pts > max) issues.push({ level: 'error', text: `${b.name} is ${pts - max} points over its ${b.maxPct}% share (${pts} of ${max}).` })
    if (pts < min) issues.push({ level: 'error', text: `${b.name} needs ${min - pts} more points to reach its ${b.minPct}% minimum (${pts} of ${min}).` })
  }

  const all = walk(ctx)
  for (const e of army.entries) if (!ctx.unit(e.unit)) issues.push({ level: 'error', entry: e.id, text: `This version of the app doesn't know the unit "${e.unit}". It costs nothing until removed.` })

  for (const u of f.units) {
    if (u.max === undefined) continue
    const have = all.filter(w => w.unit.id === u.id)
    if (have.length > u.max) issues.push({ level: 'error', entry: have[u.max].root.id, text: `Only ${u.max} ${u.name} allowed; the army has ${have.length}.` })
  }

  for (const w of all) issues.push(...validateUnit(ctx, w))
  issues.push(...validateCards(ctx, all))
  return [...issues, ...(f.validate?.(ctx) ?? [])]
}

function validateUnit({ army, faction }: ArmyContext, { entry, unit, root }: Walked): Issue[] {
  const out: Issue[] = []
  const name = entryName(faction, entry)
  const err = (text: string) => out.push({ level: 'error', entry: root.id, text: `${name}: ${text}` })
  if (unit.extra && !army.extras) err('comes from White Dwarf or Citadel Journal, which this army has switched off.')
  const pools = new Set<string>()
  for (const o of unit.options) {
    if (!isActive(o, entry)) continue
    if (o.extra && !army.extras && hasSelection(o, entry)) err(`"${o.label}" is a White Dwarf option, which this army has switched off.`)
    if (o.type === 'choice' && o.required && !chosen(o, entry)) err(`choose a ${o.label.toLowerCase()}.`)
    if (o.type === 'attach') {
      const n = selAttached(entry, o.id).length
      if (n < (o.min ?? 0) || n > o.max) err(`must have ${o.min ?? 0}–${o.max} of ${o.label}.`)
    }
    if (o.type === 'size') {
      const n = selCount(entry, o.id)
      if (n < o.min || n > o.max) err(`must have ${o.min}–${o.max} models; ${n} chosen.`)
    }
    if (o.type === 'group') {
      pools.add(o.who)
      const n = selGroups(entry, o.id).filter(g => g.length).length
      if (n < (o.min ?? 0)) err(`needs ${o.min} × ${o.label.toLowerCase()}; ${n} chosen.`)
      if (n > o.max) err(`may only have ${o.max} × ${o.label.toLowerCase()}.`)
    }
    if (o.type === 'toggle' && o.needs === 'weaponTeam' && selToggle(entry, o.id) && !hasTeam(unit, entry)) err(`"${o.label}" needs a weapons team.`)
    if (o.type === 'choice' && selChoice(entry, o.id) === 'slick-crew' && !hasTeam(unit, entry)) err('Slick Crew is only for squads with a weapons team.')
    if (o.type === 'cards') {
      const held = selCards(entry, o.id)
      const n = Object.values(held).reduce((a, b) => a + b, 0)
      if (o.max !== undefined && n > o.max) err(`may carry ${o.max} wargear card${o.max === 1 ? '' : 's'}; ${n} chosen.`)
      for (const [id, qty] of Object.entries(held)) {
        const c = cardById(id)
        if (!c) { err(`unknown card "${id}".`); continue }
        const why = cardBlock(faction, c, o, unit, entry)
        if (why) err(`${c.name} – ${why.toLowerCase()}.`)
        else if (qty > cardLimit(c, unit, entry)) err(`${c.name} can only be bought for ${cardLimit(c, unit, entry)} weapon(s).`)
      }
    }
  }
  for (const who of pools) if (freeModels(unit, entry, who) < 0) err(`more weapons than ${who} models to carry them.`)
  return out
}

const hasTeam = (u: Unit, e: Entry) => u.options.some(o => o.type === 'group' && o.lists.includes('heavy') && selGroups(e, o.id).some(g => g.length))

function validateCards(ctx: ArmyContext, all: Walked[]): Issue[] {
  const out: Issue[] = []
  const holders = new Map<string, Walked[]>()
  const vehicleSets = new Map<string, Walked[]>()
  for (const w of all) {
    const held = heldCards(w.unit, w.entry)
    for (const h of held) if (h.card.deck === 'wargear') holders.set(h.card.id, [...(holders.get(h.card.id) ?? []), w])
    const set = held.filter(h => h.card.deck === 'vehicle').map(h => h.card.id).sort().join('+')
    if (set) vehicleSets.set(set, [...(vehicleSets.get(set) ?? []), w])
  }
  for (const [id, who] of holders) {
    if (who.length < 2) continue
    const c = cardById(id)!
    const names = who.map(w => entryName(ctx.faction, w.entry)).join(', ')
    if (ctx.faction.rarityLimits) {
      if (c.rarity !== 'Uncommon') out.push({ level: 'error', entry: who[1].root.id, ref: ctx.faction.rarityLimits, text: `${c.name} is ${c.rarity}, so the army may only have one. It is carried by ${who.length} characters (${names}).` })
    } else if (ctx.army.cardRule === 'once') out.push({ level: 'error', entry: who[1].root.id, ref: 'Codex p73', text: `${c.name} is carried by ${who.length} characters (${names}). Each card can only be given to one.` })
    else if (c.rarity === 'Unique') out.push({ level: 'error', entry: who[1].root.id, text: `${c.name} is Unique: one per army.` })
    else if (c.rarity === 'Rare') out.push({ level: 'note', entry: who[1].root.id, text: `${c.name} is Rare and taken ${who.length} times. You may only use as many as were published, so check with your opponent.` })
  }
  for (const [set, who] of vehicleSets) {
    if (who.length < 2) continue
    const names = set.split('+').map(id => cardById(id)?.name).join(' + ')
    out.push({ level: 'error', entry: who[1].root.id, ref: 'Dark Millennium', text: `${who.length} vehicles carry the same set of vehicle cards (${names}). Each vehicle's set must be different.` })
  }
  return out
}

/** Everything a faction can use, for the reference pages. */
export function catalog(f: Faction) {
  const deck = cards.filter(c => cardInArmy(f, c))
  const choices = f.units.flatMap(u => u.options.flatMap(o => (o.type === 'choice' ? o.choices : [])))
  const toggles = f.units.flatMap(u => u.options.flatMap(o => (o.type === 'toggle' ? [o] : [])))
  return {
    cards: deck,
    weapons: new Set([
      ...f.units.flatMap(u => u.loadout.flatMap(l => l.weapons)), ...choices.flatMap(c => [...(c.loadout?.weapons ?? []), ...(c.weapons ?? [])]),
      ...toggles.flatMap(o => o.weapons ?? []), ...Object.values(f.lists).flatMap(l => l.items.map(i => i.weapon)), ...deck.flatMap(c => c.weapon ?? []),
    ]),
    rules: new Set([...(f.rules ?? []), ...f.units.flatMap(u => u.rules), ...choices.flatMap(c => c.rules ?? []), ...toggles.flatMap(o => o.rule ?? [])]),
    datafaxes: new Set(f.units.flatMap(u => u.datafax ?? [])),
  }
}

/** Models that count towards phasing out, and how few must be left for it to happen. */
export function phaseOut(ctx: ArmyContext): { of: number; at: number } | null {
  const p = ctx.faction.phaseOut
  if (!p) return null
  const of = walk(ctx).filter(w => w.unit.rules.includes(p.rule)).reduce((n, w) => n + modelLines(w.unit, w.entry).reduce((m, l) => m + l.count, 0), 0)
  return { of, at: Math.floor((of * p.pct) / 100) }
}

/** Would adding this unit break an army rule, or make a broken one worse? Used for the hints on the Add screen. */
export function addWarning(ctx: ArmyContext, unitId: string): string | null {
  const strip = (i: Issue) => i.text.replace(/\d+/g, '#').replace(/s\b/g, '').replace(/\b(i|are)\b/g, 'be')
  const old = validate(ctx)
  const before = new Set(old.map(strip))
  const same = new Set(old.map(i => i.text))
  const excess = (c: ArmyContext) => (c.faction.structure?.(c) ?? []).reduce((n, r) => n + Math.max(0, r.used - r.max), 0)
  const entry = createEntry(ctx.faction, unitId)
  const next = { ...ctx, army: { ...ctx.army, entries: [...ctx.army.entries, entry] } }
  const name = entryName(ctx.faction, entry)
  // Unfinished choices inside the new unit aren't a reason not to add it.
  const found = validate(next).filter(i => i.level === 'error' && !i.text.startsWith(`${name}: `))
  const worse = excess(next) > excess(ctx)
  return (found.find(i => !before.has(strip(i))) ?? (worse ? found.find(i => !same.has(i.text)) : undefined))?.text ?? null
}
