import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cards } from '../src/data/cards.ts'
import { datafaxById, datafaxes } from '../src/data/datafaxes.ts'
import { imperialGuard } from '../src/data/factions/imperial-guard.ts'
import { necrons as nec } from '../src/data/factions/necrons.ts'
import { ruleById, rules } from '../src/data/rules.ts'
import { armour, traits, weaponById, weapons } from '../src/data/weapons.ts'
import { armyCost, bandCosts, cardBlock, cardById, catalog, context, createEntry, entryCost, findUnit, modelCount, phaseOut, profiles, validate } from '../src/engine/engine.ts'
import type { Army, CardsOption, Entry, Selection } from '../src/engine/types.ts'
import { decodeArmy, encodeArmy, readArmy } from '../src/state/share.ts'
import { armyText } from '../src/ui/summary.ts'

const entry = (unit: string, sel: Record<string, Selection> = {}): Entry => { const e = createEntry(nec, unit); return { ...e, sel: { ...e.sel, ...sel } } }
const army = (entries: Entry[], limit = 2000): Army => ({ id: 'n', name: 'Tomb', faction: 'necrons', limit, cardRule: 'once', extras: false, created: 0, updated: 0, entries })
const errors = (a: Army) => validate(context(a, nec)).filter(i => i.level === 'error').map(i => i.text)
const has = (a: Army, re: RegExp) => assert.ok(errors(a).some(t => re.test(t)), `expected ${re} in:\n${errors(a).join('\n')}`)
const hasNot = (a: Army, re: RegExp) => assert.ok(!errors(a).some(t => re.test(t)), `did not expect ${re} in:\n${errors(a).join('\n')}`)

const sample = () => [
  entry('necron-lord', { weapon: 'scythe-staff', cards: { 'resurrection-orb': 1, 'phase-shifter': 1 } }), // 110 + 10 + 75 + 10 = 205
  entry('necron-guardian', { weapon: 'scythe-blaster', cards: { 'travellers-scythe': 1, targeter: 1 } }), // 85 + 10 + 40 + 2 = 137
  entry('necron-champion', { weapon: 'scythe-staff', cards: { 'phase-shifter': 1 } }), // 55 + 20 + 10 = 85
  entry('necron-warriors', { size: 10 }), // 400
  entry('flayed-ones', { size: 5 }), // 140
  entry('scarabs', { size: 2 }), // 60
  entry('destroyers', { size: 3 }), // 225
  entry('tomb-spyder', { weapon: 'projector' }), // 125
  entry('monolith'), // 400
]

test('prices match the codex', () => {
  assert.deepEqual(sample().map(e => entryCost(nec, e)), [205, 137, 85, 400, 140, 60, 225, 125, 400])
  assert.equal(armyCost(nec, army(sample())), 1777)
  assert.deepEqual(bandCosts(nec, sample()), { characters: 205 + 137 + 85, squads: 400 + 140 + 60 + 225, support: 525 })
  assert.deepEqual(errors(army(sample())), [])
  const least = Object.fromEntries(nec.units.map(u => [u.id, entryCost(nec, createEntry(nec, u.id))]))
  assert.deepEqual(least, {
    'necron-lord': 110, 'necron-guardian': 85, 'necron-champion': 55, deceiver: 310, nightbringer: 300, 'necron-warriors': 200, immortals: 275, pariahs: 159,
    'flayed-ones': 84, wraiths: 55, deathmarks: 250, destroyers: 225, scarabs: 30, 'tomb-spyder': 125, 'heavy-destroyers': 120, monolith: 400,
  })
})

test('the 19 Necron cards have the codex prices and rarities', () => {
  const list = (r: string) => cards.filter(c => c.source.startsWith('Codex: Necrons') && c.rarity === r).map(c => c.points).sort((a, b) => a - b)
  assert.deepEqual(list('Uncommon'), [5, 10, 18, 35, 40])
  assert.deepEqual(list('Rare'), [15, 15, 25, 25, 30, 35, 75, 75])
  assert.deepEqual(list('Unique'), [15, 20, 30, 40, 40, 45])
})

test('commanders, C’tan, Scarabs and squad sizes', () => {
  has(army([entry('necron-warriors')]), /needs a Necron Lord or the Deceiver/)
  has(army([entry('nightbringer')]), /needs a Necron Lord or the Deceiver/)
  hasNot(army([entry('deceiver')]), /needs a Necron Lord/)
  has(army([entry('deceiver'), entry('nightbringer')]), /can’t be in the same army/)
  has(army([entry('deceiver')], 1999), /games of 2000 points or more/)
  has(army([entry('necron-lord'), entry('necron-lord')]), /Only 1 Necron Lord/)
  has(army([entry('pariahs'), entry('pariahs')]), /Only 1 Pariahs/)
  has(army([entry('necron-warriors'), entry('scarabs', { size: 2 }), entry('scarabs')]), /3 Scarabs, but the Necron Warrior squads only allow 2/)
  hasNot(army([entry('necron-warriors'), entry('necron-warriors'), entry('scarabs', { size: 4 })]), /Scarabs/)
  has(army([entry('necron-champion')]), /1 Necron Champion, but only 0/)
  has(army([entry('necron-champion'), entry('necron-champion'), entry('immortals')]), /2 Necron Champions, but only 1 Necron Warrior or Immortal squad to lead/)
  hasNot(army([entry('necron-champion'), entry('necron-champion'), entry('immortals'), entry('necron-warriors')]), /Champion/)
  has(army([entry('wraiths', { size: 4 })]), /must have 1–3 models; 4 chosen/)
})

test('characters list C’tan first, and Champions saved inside a squad move out', () => {
  assert.deepEqual(nec.units.filter(u => u.band === 'characters' && !u.hidden).map(u => u.id), ['deceiver', 'nightbringer', 'necron-lord', 'necron-guardian', 'necron-champion'])
  const old = army([entry('necron-warriors', { champion: [entry('necron-champion', { weapon: 'scythe-staff' })] })])
  const now = readArmy(JSON.parse(JSON.stringify(old)))!
  assert.deepEqual(now.entries.map(e => [e.unit, entryCost(nec, e)]), [['necron-warriors', 200], ['necron-champion', 75]])
})

test('cards: bearers, rarity and one Unique each', () => {
  const lord = (c: string[]) => entry('necron-lord', { cards: Object.fromEntries(c.map(x => [x, 1])) })
  const guard = (c: string[], weapon = 'scythe-blaster') => entry('necron-guardian', { weapon, cards: Object.fromEntries(c.map(x => [x, 1])) })
  has(army([lord(['crown-nemesor'])]), /necron guardian only/i)
  has(army([guard(['resurrection-orb'])]), /necron lord only/i)
  has(army([guard(['crown-nemesor', 'diviners-orrery'])]), /one unique card per model/i)
  has(army([guard(['travellers-scythe'], 'blaster')]), /needs a warscythe/i)
  has(army([lord(['solar-pulse']), guard(['solar-pulse'])]), /Solar Pulse is Rare/)
  hasNot(army([lord(['phase-shifter']), guard(['phase-shifter'])]), /Phase Shifter/)
  has(army([lord(['phase-shifter', 'conversion-field'])]), /one energy field per model/i)
  has(army([lord(['storm-shield'])]), /not for this army/i)
  const g = findUnit(imperialGuard, 'commissar')!
  const slot = g.options.find(o => o.type === 'cards') as CardsOption
  assert.equal(cardBlock(imperialGuard, cardById('phase-shifter')!, slot, g, createEntry(imperialGuard, 'commissar')), 'Not for this army')
})

test('counts: models, phase out, strategy and the Tomb Spyder', async () => {
  const a = army(sample())
  assert.equal(a.entries.reduce((n, e) => n + modelCount(nec, e), 0), 1 + 1 + 1 + 10 + 5 + 2 + 3 + 1 + 1)
  // Not the Spyder or the Monolith: 23 Necrons, a quarter of which is 5.75.
  assert.deepEqual(phaseOut(context(a, nec)), { of: 23, at: 5 })
  assert.equal(nec.strategy(context(a, nec)), '3')
  assert.match(nec.strategy(context(army([entry('necron-lord', { cards: { 'mantle-stormlord': 1 } })]), nec)), /^5/)
  assert.match(nec.strategy(context(army([entry('deceiver')]), nec)), /^5/)
  assert.equal(profiles(findUnit(nec, 'tomb-spyder')!, entry('tomb-spyder', { weapon: 'projector' }))[0].stats.A, '2')
  assert.match(armyText(nec, a), /3 Destroyers/)
  assert.deepEqual((await decodeArmy(await encodeArmy(a)))!.entries, a.entries)
})

test('a renamed unit still says what it is', () => {
  const text = (name?: string) => armyText(nec, army([{ ...entry('necron-lord'), name }]))
  assert.match(text('A’kth N’tan'), /A’kth N’tan \(Necron Lord\) – 110 pts/)
  assert.match(text(), /^Necron Lord – 110 pts/m)
  assert.match(text(' Necron Lord '), /^Necron Lord – 110 pts/m)
})

test('every reference exists, and every entry belongs to an army', () => {
  const books = [imperialGuard, nec].map(catalog)
  for (const b of books) {
    for (const w of b.weapons) { assert.ok(weaponById(w), w); weaponById(w)!.traits.filter(t => !/blast$/.test(t)).forEach(t => assert.ok(traits[t], t)) }
    for (const r of b.rules) assert.ok(ruleById(r), r)
    for (const d of b.datafaxes) assert.ok(datafaxById(d), d)
  }
  for (const u of nec.units) for (const l of [...u.loadout, ...u.options.flatMap(o => (o.type === 'choice' ? o.choices.flatMap(c => c.loadout ?? []) : []))]) assert.ok(armour[l.armour ?? 'none'], l.armour)
  const orphans = (all: { id: string }[], pick: (b: (typeof books)[number]) => Set<string>) => all.map(x => x.id).filter(id => !books.some(b => pick(b).has(id)))
  assert.deepEqual({ weapons: orphans(weapons, b => b.weapons), rules: orphans(rules, b => b.rules), fax: orphans(datafaxes, b => b.datafaxes) }, { weapons: [], rules: [], fax: [] })
})
