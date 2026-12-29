import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cards } from '../src/data/cards.ts'
import { datafaxById } from '../src/data/datafaxes.ts'
import { imperialGuard as ig } from '../src/data/factions/imperial-guard.ts'
import { ruleById } from '../src/data/rules.ts'
import { armour, weaponById } from '../src/data/weapons.ts'
import { addWarning, armyCost, bandCosts, cardById, cloneEntry, context, createEntry, entryCost, modelLines, validate } from '../src/engine/engine.ts'
import { armourText, modelsText, weaponList } from '../src/ui/helpers.ts'
import { armyText } from '../src/ui/summary.ts'
import type { Army, Entry, Selection } from '../src/engine/types.ts'
import { decodeArmy, encodeArmy, readFile, toFile } from '../src/state/share.ts'

const entry = (unit: string, sel: Record<string, Selection> = {}): Entry => { const e = createEntry(ig, unit); return { ...e, sel: { ...e.sel, ...sel } } }
const army = (entries: Entry[], x: Partial<Army> = {}): Army => ({ id: 'a', name: 'Test', faction: ig.id, limit: 1500, cardRule: 'once', extras: false, created: 0, updated: 0, entries, ...x })
const errors = (a: Army) => validate(context(a, ig)).filter(i => i.level === 'error').map(i => i.text)
const has = (a: Army, re: RegExp) => assert.ok(errors(a).some(t => re.test(t)), `expected ${re} in:\n${errors(a).join('\n')}`)
const hasNot = (a: Army, re: RegExp) => assert.ok(!errors(a).some(t => re.test(t)), `did not expect ${re} in:\n${errors(a).join('\n')}`)

/** The codex's own 1,500 point army, p94. */
const sample = () => [
  entry('command-hq', {
    officer: 'colonel', 'officer-weapons': ['power-sword', 'boltgun'], exchange: [['meltagun'], ['meltagun']], teams: [['missile-launcher']],
    psyker: [entry('psyker-hq', { level: 'master', cards: { 'force-sword': 1 }, 'psyker-weapons': ['bolt-pistol'] })], transport: [entry('squad-chimera', { launcher: 'defender' })],
  }),
  entry('guard-squad', { special: [['flamer']], teams: [['heavy-bolter']] }),
  entry('heavy-squad', { teams: [['autocannon'], ['autocannon'], ['heavy-bolter']], veteran: 'slick-crew' }),
  entry('ratlings', { veteran: 'dead-eye' }),
  entry('leman-russ'),
  entry('command-squad', { 'officer-weapons': ['boltgun'], teams: [['lascannon'], ['heavy-bolter']], psyker: [entry('psyker', { cards: { 'force-rod': 1 } })] }, 'Catachan'),
  entry('guard-squad', { 'sergeant-weapons': ['bolt-pistol'], special: [['plasma-gun']], teams: [['missile-launcher']], transport: [entry('squad-chimera')] }),
  entry('rough-riders'),
]

test('the codex sample army costs exactly what the codex says', () => {
  assert.deepEqual(sample().map(e => entryCost(ig, e)), [423, 117, 122, 105, 205, 150, 278, 100])
  assert.equal(armyCost(ig, army(sample())), 1500)
})
test('the codex sample army is legal', () => assert.deepEqual(errors(army(sample())), []))

test('every id in the data points at something', () => {
  for (const u of ig.units) {
    const weapons = [...u.loadout, ...u.options.flatMap(o => (o.type === 'choice' ? o.choices.flatMap(c => (c.loadout ? [c.loadout] : [])) : []))].flatMap(l => l.weapons)
    for (const w of weapons) assert.ok(weaponById(w), `${u.id}: weapon ${w}`)
    for (const l of u.loadout) if (l.armour) assert.ok(armour[l.armour], `${u.id}: armour ${l.armour}`)
    for (const r of u.rules) assert.ok(ruleById(r), `${u.id}: rule ${r}`)
    for (const c of u.fixedCards ?? []) assert.ok(cardById(c), `${u.id}: card ${c}`)
    if (u.datafax) assert.ok(datafaxById(u.datafax), `${u.id}: datafax`)
    for (const o of u.options) {
      if (o.type === 'attach') assert.ok(ig.units.some(x => x.id === o.unit), `${u.id}: ${o.unit}`)
      if (o.type === 'toggle' && o.rule) assert.ok(ruleById(o.rule), `${u.id}: ${o.rule}`)
      if (o.type === 'choice') for (const c of o.choices) { c.rules?.forEach(r => assert.ok(ruleById(r), r)); [...(c.cards ?? []), ...(c.includedCards ?? [])].forEach(r => assert.ok(cardById(r), r)); c.weapons?.forEach(r => assert.ok(weaponById(r), r)) }
    }
  }
  for (const l of Object.values(ig.lists)) for (const i of l.items) assert.ok(weaponById(i.weapon), i.weapon)
  for (const c of cards) if (c.weapon) assert.ok(weaponById(c.weapon), c.weapon)
})

test('bands: Command is capped at 50% and Battle Line needs 25%', () => {
  has(army([entry('command-hq'), entry('macharius'), entry('yarrick'), entry('commissar')], { limit: 700 }), /Command is \d+ points over/)
  has(army([entry('command-hq')]), /Battle Line needs 375 more/)
  has(army(sample(), { limit: 1499 }), /1 points over the 1499 limit/)
})

test('named characters pay for their own cards; Al’rahem’s targeter is included', () => {
  assert.equal(entryCost(ig, entry('yarrick')), 170 + 20 + 10 + 5)
  assert.equal(bandCosts(ig, [entry('yarrick')]).command, 205)
  assert.match(armyText(ig, army([entry('yarrick')])), /Battle Claw \(10\), Force Field \(20\), Bale Eye \(5\)/)
  assert.equal(entryCost(ig, entry('command-hq', { officer: 'alrahem' })) - entryCost(ig, entry('command-hq', { officer: 'captain' })), 25 + 16)
  assert.match(armyText(ig, army([entry('command-hq', { officer: 'alrahem' })])), /Cards: Claw of the Desert Tigers \(16\), Targeter$/m)
  assert.equal(entryCost(ig, entry('rr-command', { officer: 'kamir' })) - entryCost(ig, entry('rr-command')), 29 + 20 + 2)
  assert.equal(bandCosts(ig, [entry('rr-command', { officer: 'kamir' })]).command, 166)
})

test('Command HQ: exactly one, and Mogul Kamir counts', () => {
  has(army([entry('guard-squad')]), /needs a Command HQ/)
  has(army([entry('command-hq'), entry('command-hq')]), /Only one Command HQ/)
  const kamir = entry('rr-command', { officer: 'kamir' })
  assert.equal(entryCost(ig, kamir), 166)
  hasNot(army([kamir, entry('rough-riders')]), /Command HQ/)
  has(army([kamir, entry('command-hq'), entry('rough-riders')]), /Only one Command HQ/)
})

test('Command squads need as many Guard squads, HQ included', () => {
  has(army([entry('command-hq'), entry('command-squad'), entry('guard-squad')]), /2 Command squads/)
  hasNot(army([entry('command-hq'), entry('command-squad'), entry('guard-squad'), entry('heavy-squad')]), /Command squads \(HQ/)
  has(army([entry('command-hq'), entry('rr-command'), entry('guard-squad')]), /Rough Rider Command Squad\(s\) need/)
})

test('regimental squads support additional units', () => {
  const hq = entry('command-hq')
  hasNot(army([hq, entry('guard-squad'), entry('leman-russ')]), /additional units/)
  has(army([hq, entry('guard-squad'), entry('leman-russ'), entry('ogryns')]), /2 additional units, but only 1 regimental squad /)
  // The fourth squad under one HQ is an additional unit, which the first three support.
  hasNot(army([hq, ...Array.from({ length: 4 }, () => entry('guard-squad'))]), /additional units/)
  has(army([hq, ...Array.from({ length: 7 }, () => entry('guard-squad'))], { limit: 3000 }), /4 additional units, but only 3/)
  // A Chimera bought with a squad is not a unit of its own.
  hasNot(army([hq, entry('guard-squad', { transport: [entry('squad-chimera')] })]), /additional units/)
})

test('Shaefer’s points come from Command, his squad’s from Battle Line', () => {
  const e = entry('last-chancers')
  assert.equal(entryCost(ig, e), 210)
  assert.deepEqual(bandCosts(ig, [e]), { command: 110, battle: 100, support: 0 })
})

test('heavy weapons squads need three weapons and squads can’t overfill', () => {
  has(army([entry('heavy-squad', { teams: [['mortar']] })]), /needs 3 × weapons team; 1 chosen/)
  has(army([entry('command-hq', { teams: [['mortar'], ['mortar']], exchange: [['flamer']] })]), /more weapons than guardsman/)
})

test('veteran abilities: prices, limits and Storm Troopers', () => {
  assert.equal(entryCost(ig, entry('ratlings', { veteran: 'crazed' })), 130)
  assert.equal(entryCost(ig, entry('ratlings', { veteran: 'grizzled' })), 110)
  has(army([entry('storm-troopers')]), /choose a veteran ability/)
  has(army([entry('guard-squad', { veteran: 'slick-crew' })]), /Slick Crew is only/)
  const ogryn = ig.units.find(u => u.id === 'ogryns')!.options.find(o => o.id === 'veteran')
  assert.ok(ogryn?.type === 'choice' && !ogryn.choices.some(c => ['stealthy', 'guerrillas', 'freedom-fighters'].includes(c.id)))
})

test('wargear cards: allowance, fields, psykers and one per army', () => {
  has(army([entry('command-hq', { officer: 'captain', cards: { scanner: 1, immune: 1, 'bionic-leg': 1 } })]), /may carry 2 wargear cards; 3 chosen/)
  hasNot(army([entry('command-hq', { officer: 'colonel', cards: { scanner: 1, immune: 1, 'bionic-leg': 1 } })]), /wargear card/)
  has(army([entry('commissar', { cards: { 'refractor-field': 1, 'conversion-field': 1 } })]), /one energy field/)
  has(army([entry('commissar', { cards: { 'force-sword': 1 } })]), /psykers only/)
  const twice = [entry('commissar', { cards: { 'conversion-field': 1 } }), entry('command-squad', { cards: { 'conversion-field': 1 } })]
  has(army(twice), /carried by 2 characters/)
  hasNot(army(twice, { cardRule: 'rarity' }), /Conversion Field/)
  assert.equal(entryCost(ig, entry('command-hq', { officer: 'alrahem', cards: { scanner: 1 } })), 116, 'Al’rahem takes no other wargear')
})

test('vehicle cards: per weapon, restrictions and matching sets', () => {
  assert.equal(entryCost(ig, entry('leman-russ', { 'vehicle-cards': { 'vc-heavy-flamer': 2 } })), 225)
  has(army([entry('hellhound', { 'vehicle-cards': { 'vc-heavy-flamer': 2 } })]), /only be bought for 1/)
  has(army([entry('griffon', { 'vehicle-cards': { 'electro-hull': 1 } })]), /crewed in the open/)
  has(army([entry('leman-russ', { 'vehicle-cards': { searchlight: 1 } }), entry('basilisk', { 'vehicle-cards': { searchlight: 1 } })]), /same set of vehicle cards/)
  hasNot(army([entry('leman-russ', { 'vehicle-cards': { searchlight: 1 } }), entry('basilisk', { 'vehicle-cards': { searchlight: 1, 'ablative-armour': 1 } })]), /same set/)
})

test('White Dwarf and Citadel Journal options are off unless allowed', () => {
  has(army([entry('demolition-team')]), /switched off/)
  hasNot(army([entry('demolition-team')], { extras: true }), /switched off/)
  has(army([entry('leman-russ', { 'tank-commander': true })]), /switched off/)
})

test('model lines replace, add and split correctly', () => {
  const u = ig.units.find(x => x.id === 'guard-squad')!
  const lines = modelLines(u, entry('guard-squad', { special: [['flamer']], teams: [['lascannon']], 'sergeant-weapons': ['power-sword'] }))
  assert.deepEqual(lines.map(l => [l.name, l.count, l.weapons.join()]), [
    ['Sergeant', 1, 'laspistol,sword,frag-grenade,power-sword'], ['Guardsman', 6, 'lasgun,frag-grenade'],
    ['Weapons team', 2, 'lascannon,lasgun,frag-grenade'], ['Guardsman', 1, 'flamer,frag-grenade'],
  ])
})

test('Add screen warns only about new problems', () => {
  const ctx = context(army([entry('command-hq'), entry('guard-squad')]), ig)
  assert.equal(addWarning(ctx, 'leman-russ'), null)
  assert.equal(addWarning(ctx, 'heavy-squad'), null)
  assert.match(addWarning(ctx, 'command-hq')!, /Only one Command HQ/)
  // With a rule already broken, warn about what makes it worse, not about what helps.
  const over = context(army([entry('command-hq'), entry('guard-squad'), entry('leman-russ'), entry('ogryns'), entry('ratlings')]), ig)
  assert.equal(addWarning(over, 'guard-squad'), null)
  assert.match(addWarning(over, 'leman-russ')!, /4 additional units/)
})

test('copies, files and links keep the army intact', async () => {
  const a = army(sample())
  const copy = cloneEntry(a.entries[0])
  assert.equal(entryCost(ig, copy), 423)
  assert.notEqual((copy.sel.psyker as Entry[])[0].id, (a.entries[0].sel.psyker as Entry[])[0].id)
  assert.deepEqual(readFile(toFile([a]))[0].entries, JSON.parse(JSON.stringify(a.entries)))
  const linked = await decodeArmy(await encodeArmy(a))
  assert.equal(armyCost(ig, linked!), 1500)
  assert.deepEqual(errors(linked!), [])
  assert.equal(await decodeArmy('nonsense'), null)
  assert.deepEqual(readFile('{"armies":[{"faction":"nope"},5]}'), [])
})

test('wording: model counts, weapon lists and armour read properly', () => {
  assert.equal(modelsText(9, 'Guardsman'), '9 Guardsmen')
  assert.equal(modelsText(5, 'Ogryn'), '5 Ogryns')
  assert.equal(modelsText(2, 'Weapons team'), 'Weapons team (2 models)')
  assert.equal(modelsText(4, 'Weapons team'), '2 Weapons teams (2 models each)')
  assert.equal(weaponList(['laspistol', 'sword', 'frag-grenade']), 'Laspistol, sword, frag grenades')
  assert.equal(armourText('flak'), 'Flak (6+ save, 5+ against blast)')
  assert.equal(armourText('carapace'), 'Carapace (4+ save)')
})
