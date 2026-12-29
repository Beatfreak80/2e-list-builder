// Codex: Necrons (unofficial, home-made). Points, profiles and limits are from that codex, pp. 10-27.
import { selCards, selCount } from '../../engine/engine.ts'
import type {
  ArmyContext, CardsOption, Choice, ChoiceOption, Faction, Issue, Loadout, Profile, SizeOption, StructureRow, Unit,
} from '../../engine/types.ts'

const prof = (name: string, line: string): Profile => {
  const [M, WS, BS, S, T, W, I, A, Ld] = line.split(' ')
  return { name, stats: { M, WS, BS, S, T, W, I, A, Ld } }
}
const load = (who: string, name: string, weapons: string[], armour = 'save-2'): Loadout => ({ who, name, count: 1, weapons, armour })
const cardsFor = (who: string, max: number): CardsOption => ({ type: 'cards', id: 'cards', deck: 'wargear', who, label: 'Wargear cards', max })

const NECRON = ['well-be-back', 'necron-unbreakable']
const TROOPS = [...NECRON, 'isolated', 'ponderous']
const CTAN = ['ctan', 'necrodermis', 'drain-life', 'ctan-terror']

/** A character's weapon: what they start with, or a Warscythe with a gun built in. */
const arms = (who: string, name: string, list: [id: string, label: string, points: number, weapons: string[]][]): ChoiceOption => ({
  type: 'choice', id: 'weapon', label: 'Weapon', required: true,
  choices: list.map(([id, label, points, weapons]): Choice => ({ id, name: label, points, loadout: load(who, name, weapons) })),
})
const blasterOrScythe = (who: string, name: string) => arms(who, name, [
  ['blaster', 'Gauss blaster', 0, ['gauss-blaster']],
  ['scythe-blaster', 'Warscythe with gauss blaster', 10, ['warscythe', 'gauss-blaster']],
  ['scythe-staff', 'Warscythe with Staff of Light', 20, ['warscythe', 'staff-of-light']],
])

/** A squad bought by the model. */
const squad = (id: string, name: string, band: string, who: string, points: number, min: number, max: number, line: string, weapons: string[], blurb: string, source: string,
  x: Partial<Unit> & { armour?: string; profile?: string; help?: string } = {}): Unit => {
  const { armour, profile, help, options = [], ...rest } = x
  const size: SizeOption = { type: 'size', id: 'size', who: 'model', label: 'Models', name: who, points, min, max, help }
  return {
    id, name, band, points: 0, pointsNote: `${points} per model`, models: 0, blurb, source: `Codex ${source}`, rules: TROOPS,
    profiles: [prof(profile ?? who, line)], loadout: [load('model', who, weapons, armour)], options: [size, ...options], ...rest,
  }
}

const units: Unit[] = [
  // ---- Characters ----
  {
    id: 'deceiver', name: 'The Deceiver', band: 'characters', points: 310, max: 1, models: 1, tags: ['ctan'], blurb: 'Takes command of the army. Games of 2000 points or more, and never with the Nightbringer.', source: 'Codex p22',
    profiles: [prof('Deceiver', '6 7 4 7 6 5 6 4 10')], loadout: [load('hero', 'Deceiver', ['no-weapons'], 'necrodermis')], rules: [...CTAN, 'grand-illusion', 'deceive', 'dreadful-visage', 'misdirect'], options: [],
  },
  {
    id: 'nightbringer', name: 'The Nightbringer', band: 'characters', points: 300, max: 1, models: 1, tags: ['ctan'], blurb: 'Can’t command: you still need a Necron Lord. Games of 2000 points or more, and never with the Deceiver.', source: 'Codex p22',
    profiles: [prof('Nightbringer', '6 9 4 8 8 7 10 5 10')], loadout: [load('hero', 'Nightbringer', ['nightbringer-scythe', 'lightning-arc'], 'necrodermis')], rules: [...CTAN, 'gaze-of-death'], options: [],
  },
  {
    id: 'necron-lord', name: 'Necron Lord', band: 'characters', points: 110, max: 1, models: 1, blurb: 'Commands the army, unless the Deceiver is there. Up to 3 wargear cards.', source: 'Codex p23',
    profiles: [prof('Necron Lord', '4 6 6 5 6 3 5 3 10')], loadout: [], rules: [...NECRON, 'free-shooter'],
    options: [
      arms('lord', 'Necron Lord', [['staff', 'Staff of Light', 0, ['staff-of-light']], ['scythe-staff', 'Warscythe with Staff of Light', 10, ['warscythe', 'staff-of-light']]]),
      cardsFor('lord', 3),
    ],
  },
  {
    id: 'necron-guardian', name: 'Necron Guardian', band: 'characters', points: 85, models: 1, blurb: 'A squad he joins may run. Up to 2 wargear cards.', source: 'Codex p23',
    profiles: [prof('Necron Guardian', '4 5 5 5 6 2 4 2 10')], loadout: [], rules: [...NECRON, 'free-shooter', 'guardian-run'],
    options: [blasterOrScythe('guardian', 'Necron Guardian'), cardsFor('guardian', 2)],
  },
  {
    id: 'necron-champion', name: 'Necron Champion', band: 'characters', points: 55, models: 1, blurb: 'Leads a Necron Warrior or Immortal squad, one for each. 1 wargear card.', source: 'Codex p23',
    profiles: [prof('Necron Champion', '4 4 4 4 5 2 4 1 10')], loadout: [], rules: [...NECRON, 'free-shooter', 'ponderous'],
    options: [blasterOrScythe('champion', 'Necron Champion'), cardsFor('champion', 1)],
  },

  // ---- Squads ----
  squad('necron-warriors', 'Necron Warriors', 'squads', 'Necron Warrior', 40, 5, 10, '4 4 4 4 5 1 2 1 10', ['gauss-flayer'], '5 to 10 Warriors with gauss flayers. Each squad allows 2 Scarabs.', 'p24'),
  squad('immortals', 'Immortals', 'squads', 'Immortal', 55, 5, 10, '4 4 4 5 6 1 3 1 10', ['gauss-blaster'], '5 to 10 Immortals with gauss blasters.', 'p24'),
  squad('pariahs', 'Pariahs', 'squads', 'Pariah', 53, 3, 10, '4 4 4 5 5 1 3 2 10', ['warscythe', 'gauss-blaster'], '3 to 10 Pariahs with Warscythes. One squad per army.', 'p24', { max: 1, rules: ['pariah', 'soulless', 'psychic-abomination'] }),
  squad('flayed-ones', 'Flayed Ones', 'squads', 'Flayed One', 28, 3, 10, '4 4 4 4 4 1 4 2 10', ['necron-claws'], '3 to 10 infiltrators who cause fear and may run.', 'p24', { armour: 'save-3', rules: [...NECRON, 'isolated', 'necron-swift', 'infiltration', 'fear'] }),
  squad('wraiths', 'Wraiths', 'squads', 'Wraith', 55, 1, 3, '6 6 4 6 5 2 6 3 10', ['claws-barbed-tail'], '1 to 3 fast killers who pass through terrain.', 'p24', { rules: [...NECRON, 'isolated', 'necron-swift', 'wraith', 'phase-field', 'no-characters'] }),
  squad('deathmarks', 'Deathmarks', 'squads', 'Deathmark', 50, 5, 10, '4 4 4 4 5 1 2 1 10', ['synaptic-disintegrator'], '5 to 10 snipers who arrive from hyperspace.', 'p24', { rules: [...TROOPS, 'hyperspace-arrival', 'hunters-hyperspace'] }),
  squad('destroyers', 'Destroyers', 'squads', 'Destroyer', 75, 3, 5, '4 4 4 4 5 1 2 1 10', ['gauss-cannon'], '3 to 5 skimmers with gauss cannons.', 'p25', { profile: 'Necron Warrior', datafax: 'destroyer', rules: [...NECRON, 'destroyer-squadron', 'no-characters'] }),
  squad('scarabs', 'Scarabs', 'squads', 'Scarab', 30, 1, 40, '8/16 3 0 3 6 1 3 1 10', ['no-weapons'], 'Up to 2 for each Necron Warrior squad. They burrow into vehicles.', 'p25', {
    armour: 'none', rules: [...NECRON, 'scarab-independent', 'scarab-move', 'metal-destroyers'], help: 'Each one acts on its own. Up to 2 for each Necron Warrior squad in the army.',
  }),

  // ---- Support ----
  {
    id: 'tomb-spyder', name: 'Tomb Spyder', band: 'support', points: 125, models: 1, blurb: 'Makes Scarabs during the battle and helps nearby Necrons repair.', source: 'Codex p26',
    profiles: [], loadout: [], rules: ['spyder-hover', 'artificer', 'spyder-repair', 'unbreakable'],
    options: [{
      type: 'choice', id: 'weapon', label: 'Weapon', required: true,
      choices: [
        { id: 'claws', name: 'Claws', points: 0, profile: prof('Tomb Spyder', '8 2 2 6 6 2 2 3 10'), loadout: load('spyder', 'Tomb Spyder', ['necron-claws']) },
        { id: 'projector', name: 'Claw and particle projector', points: 0, note: 'Fires like a Staff of Light, for 1 Attack fewer', profile: prof('Tomb Spyder', '8 2 2 6 6 2 2 2 10'), loadout: load('spyder', 'Tomb Spyder', ['necron-claws', 'particle-projector']) },
      ],
    }],
  },
  squad('heavy-destroyers', 'Heavy Destroyers', 'support', 'Heavy Destroyer', 120, 1, 3, '4 4 4 5 6 1 3 1 10', ['heavy-gauss-cannon'], '1 to 3 tank-hunting skimmers.', 'p26', { profile: 'Immortal', datafax: 'heavy-destroyer', rules: [...NECRON, 'destroyer-squadron', 'no-characters'] }),
  {
    id: 'monolith', name: 'Monolith', band: 'support', points: 400, max: 1, models: 1, blurb: 'Floating fortress that phases Necron units across the table.', source: 'Codex p27',
    profiles: [], loadout: [load('hull', 'Monolith', ['gauss-flux-arc', 'heavy-gauss-cannon'])], datafax: 'monolith', rules: ['hyperspace-arrival', 'terror', 'power-matrix', 'monolith-move'], options: [],
  },
]

// ---- Army rules (codex pp. 10, 22) ----

const SCARABS_PER_SQUAD = 2, CTAN_GAME = 2000

function tally(ctx: ArmyContext) {
  const of = (id: string) => ctx.army.entries.filter(e => e.unit === id)
  return {
    champions: of('necron-champion'), led: of('necron-warriors').length + of('immortals').length,
    lords: of('necron-lord'), deceivers: of('deceiver'), ctan: ctx.army.entries.filter(e => ctx.unit(e.unit)?.tags?.includes('ctan')),
    scarabs: of('scarabs'), scarabCount: of('scarabs').reduce((n, e) => n + selCount(e, 'size'), 0), scarabMax: of('necron-warriors').length * SCARABS_PER_SQUAD,
  }
}

function structure(ctx: ArmyContext): StructureRow[] {
  const t = tally(ctx)
  return [
    { label: 'Necron Lord', used: t.lords.length, max: 1, help: 'The army needs a Necron Lord or the Deceiver to command it.' },
    { label: 'C’tan', used: t.ctan.length, max: ctx.army.limit >= CTAN_GAME ? 1 : 0, help: 'The Deceiver or the Nightbringer, never both, in games of 2000 points or more.' },
    { label: 'Necron Champions', used: t.champions.length, max: t.led, help: 'One for each Necron Warrior or Immortal squad.' },
    { label: 'Scarabs', used: t.scarabCount, max: t.scarabMax, help: 'Up to 2 for each Necron Warrior squad.' },
  ]
}

function validate(ctx: ArmyContext): Issue[] {
  const t = tally(ctx)
  const out: Issue[] = []
  const err = (text: string, ref: string, entry?: string) => out.push({ level: 'error', text, ref, entry })
  if (!t.lords.length && !t.deceivers.length) err('The army needs a Necron Lord or the Deceiver to command it.', 'Codex p22')
  if (new Set(t.ctan.map(e => e.unit)).size > 1) err('The Deceiver and the Nightbringer can’t be in the same army.', 'Codex p22', t.ctan[1].id)
  if (ctx.army.limit < CTAN_GAME) for (const e of t.ctan) err(`${ctx.unit(e.unit)!.name} may only be used in games of ${CTAN_GAME} points or more.`, 'Codex p22', e.id)
  if (t.champions.length > t.led) err(`${t.champions.length} Necron Champion${t.champions.length === 1 ? '' : 's'}, but only ${t.led} Necron Warrior or Immortal squad${t.led === 1 ? '' : 's'} to lead.`, 'Codex p23', t.champions[t.led].id)
  if (t.scarabCount > t.scarabMax) err(`${t.scarabCount} Scarabs, but the Necron Warrior squads only allow ${t.scarabMax}.`, 'Codex p25', t.scarabs[0].id)
  return out
}

function strategy({ army }: ArmyContext): string {
  if (army.entries.some(e => e.unit === 'deceiver')) return '5 (the Deceiver)'
  const lord = army.entries.find(e => e.unit === 'necron-lord')
  if (!lord) return 'none without a commander'
  return selCards(lord, 'cards')['mantle-stormlord'] ? '5 (Mantle of the Stormlord)' : '3'
}

export const necrons: Faction = {
  id: 'necrons', name: 'Necrons', listName: 'Codex: Necrons (unofficial)', source: 'Codex: Necrons, unofficial', strategy,
  bands: [{ id: 'characters', name: 'Characters', maxPct: 50 }, { id: 'squads', name: 'Squads', minPct: 25 }, { id: 'support', name: 'Support', maxPct: 50 }],
  starter: ['necron-lord', 'necron-warriors'], lists: {}, units, rules: ['phase-out', 'anti-psychic', 'necron-targeting'],
  rarityLimits: 'Codex p14', phaseOut: { rule: 'well-be-back', pct: 25 }, structure, validate,
}
