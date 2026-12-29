// Codex: Imperial Guard (1995). Points and limits checked against the printed
// codex (pp. 69-90) and https://2ed1993.com/factions/imperial-guard.
import { selChoice } from '../../engine/engine.ts'
import type {
  ArmyContext, AttachOption, CardsOption, Choice, ChoiceOption, Entry, Faction, GroupOption, Issue, Loadout, Profile, Stats,
  StructureRow, Unit, UnitOption, WeaponsOption,
} from '../../engine/types.ts'

const stats = (line: string): Stats => {
  const [M, WS, BS, S, T, W, I, A, Ld] = line.split(' ')
  return { M, WS, BS, S, T, W, I, A, Ld }
}
const prof = (name: string, line: string): Profile => ({ name, stats: stats(line) })
const load = (who: string, name: string, count: number, weapons: string[], armour?: string): Loadout => ({ who, name, count, weapons, armour })

const GUARD = '4 3 3 3 3 1 3 1 7'
const LIEUTENANT = '4 4 4 3 3 1 4 1 8'
const HORSE = prof('Warhorse', '8 3 0 3 3 1 3 1 5')

// ---- Reusable options ----

type Vet = [id: string, name: string, points: number]
const VETS: Vet[] = [
  ['crazed', 'Crazed', 25], ['dead-eye', 'Dead Eye Shots', 25], ['freedom-fighters', 'Freedom Fighters', 5], ['grizzled', 'Grizzled', 15],
  ['guerrillas', 'Guerrillas', 10], ['hardened', 'Hardened Fighters', 10], ['slick-crew', 'Slick Crew', 20], ['stealthy', 'Stealthy', 10],
  ['street-fighters', 'Street Fighters', 20], ['tank-hunters', 'Tank Hunters', 10],
]
const veterans = (x: { not?: string[]; prices?: Record<string, number>; required?: boolean } = {}): ChoiceOption => ({
  type: 'choice', id: 'veteran', label: 'Veteran ability', required: x.required, noDefault: true,
  help: x.required ? 'Storm Troopers are always Veterans: choose one.' : undefined,
  choices: VETS.filter(([id]) => !x.not?.includes(id)).map(([id, name, points]): Choice => ({ id, name, points: x.prices?.[id] ?? points, rules: [id] })),
})

const weaponsFor = (who: string, label: string, lists: string[], when?: UnitOption['when']): WeaponsOption => ({ type: 'weapons', id: `${who}-weapons`, who, label, lists, when })
const cardsFor = (who: string, max: number, when?: UnitOption['when']): CardsOption => ({ type: 'cards', id: 'cards', deck: 'wargear', who, label: 'Wargear cards', max, when })
const teams = (who: string, min: number, max: number, help?: string): GroupOption => ({ type: 'group', id: 'teams', who, label: 'Weapons team', groupName: 'Weapons team', lists: ['heavy'], models: 2, min, max, help })
const special = (who: string, name: string, replaces: string): GroupOption => ({ type: 'group', id: 'special', who, label: 'Special weapon', groupName: name, lists: ['special'], models: 1, max: 1, replaces })
const chimera: AttachOption = { type: 'attach', id: 'transport', unit: 'squad-chimera', label: 'Chimera', max: 1, help: 'Bought with the squad, so it doesn’t use up an additional unit choice.' }
const commLink: UnitOption = { type: 'toggle', id: 'comm-link', label: 'Comm-link', points: 30, rule: 'comm-link' }
const guardExchange: GroupOption = {
  type: 'group', id: 'exchange', who: 'guardsman', label: 'Guardsman’s weapon', groupName: 'Guardsman', lists: ['special', 'assault'], models: 1, max: 4, multi: true, replaces: 'lasgun',
  help: 'Any Guardsman not in a weapons team may swap their lasgun.',
}

const autoLauncher = (defender: boolean): ChoiceOption => ({
  type: 'choice', id: 'launcher', label: 'Auto-launchers',
  choices: [
    { id: 'frag', name: 'Frag grenades', points: 5, weapons: ['auto-launcher-frag'] },
    { id: 'blind', name: 'Blind grenades', points: 5, weapons: ['auto-launcher-blind'] },
    ...(defender ? [{ id: 'defender', name: 'Frag defender rounds', points: 10, weapons: ['frag-defender'] }] : []),
  ],
})
const vehicleCards: CardsOption = { type: 'cards', id: 'vehicle-cards', deck: 'vehicle', label: 'Vehicle cards', help: 'No limit per vehicle, but no two vehicles may carry the same set.' }

const vehicle = (id: string, name: string, points: number, weapons: string[], blurb: string, x: { defender?: boolean; tags?: string[]; rules?: string[]; options?: UnitOption[]; source?: string } = {}): Unit => ({
  id, name, band: 'battle', points, blurb, source: x.source ?? 'Codex p81', models: 1, tags: ['vehicle', ...(x.tags ?? [])],
  profiles: [], loadout: [load('crew', 'Crew', 1, weapons)], datafax: id, rules: ['reserves', ...(x.rules ?? [])],
  options: [autoLauncher(!!x.defender), ...(x.options ?? []), vehicleCards],
})

// ---- Command ----

const officer = (id: string, name: string, points: number, line: string, weapons: string[], rest: Partial<Choice> = {}): Choice =>
  ({ id, name, points, profile: prof(name, line), loadout: load('officer', name, 1, weapons, 'carapace'), rules: ['command', 'commander'], ...rest })

const HQ_CAPTAIN = '4 5 5 4 4 2 5 2 8'

const psyker = (hq: boolean): Unit => ({
  id: hq ? 'psyker-hq' : 'psyker', name: 'Primaris Psyker', band: 'command', points: 0, hidden: true, models: 1, tags: ['psyker'],
  blurb: 'Joins the squad and stays with it all battle.', source: 'Codex p78', profiles: [], loadout: [], rules: ['psyker'],
  options: [
    {
      type: 'choice', id: 'level', label: 'Rank', required: true,
      choices: ([
        ['primaris', 'Primaris Psyker', 32, '4 3 3 3 4 1 4 1 7', 1], ['champion', 'Primaris Champion', 69, '4 4 4 4 4 2 4 1 7', 2],
        ['master', 'Primaris Master', 110, '4 5 5 4 4 3 5 2 7', 3], ...(hq ? [['lord', 'Primaris Lord', 157, '4 6 6 4 4 4 6 3 8', 4]] : []),
      ] as [string, string, number, string, number][]).map(([id, name, points, line, level]): Choice => ({
        id, name, points, note: `Mastery Level ${level}`, profile: prof(name, line), loadout: load('psyker', name, 1, ['sword'], 'none'),
      })),
    },
    weaponsFor('psyker', 'Weapons', ['assault']), cardsFor('psyker', 1),
  ],
})

const guardsmenAndLaunchers = load('guardsman', 'Guardsman', 4, ['lasgun', 'frag-grenade'], 'flak')
const sergeant = load('sergeant', 'Sergeant', 1, ['laspistol', 'sword', 'frag-grenade'], 'flak')
const TEAM_HELP = 'Two Guardsmen crew one heavy weapon. A firer whose model has no lasgun counts as having a laspistol.'

const guardSquadOptions: UnitOption[] = [
  weaponsFor('sergeant', 'Sergeant’s weapons', ['assault']), teams('guardsman', 0, 1, TEAM_HELP), special('guardsman', 'Guardsman', 'lasgun'),
  veterans(), chimera,
]

const command: Unit[] = [
  {
    id: 'command-hq', name: 'Command HQ', band: 'command', points: 0, pointsNote: 'from 75', models: 5, tags: ['command-squad', 'hq'],
    blurb: 'The army’s commander and four Guardsmen. Every army needs one, unless Mogul Kamir leads it.', source: 'Codex p76',
    profiles: [prof('Guardsman', GUARD)], loadout: [guardsmenAndLaunchers], rules: ['weapons-team'],
    options: [
      {
        type: 'choice', id: 'officer', label: 'Commander', required: true,
        choices: [
          officer('captain', 'Captain', 75, HQ_CAPTAIN, ['laspistol', 'sword'], { note: '2 wargear cards' }),
          officer('colonel', 'Colonel', 100, '4 6 6 4 4 3 6 3 9', ['laspistol', 'sword'], { note: '3 wargear cards' }),
          officer('alrahem', 'Captain Al’rahem', 100, HQ_CAPTAIN, ['plasma-pistol', 'power-sword'], { note: 'Price includes 16 points for the Claw of the Desert Tigers; no other cards allowed', cards: ['claw-desert-tigers'], includedCards: ['targeter'], rules: ['command', 'commander', 'fear'] }),
          officer('chenkov', 'Captain Chenkov', 115, HQ_CAPTAIN, ['bolt-pistol', 'power-sword', 'frag-grenade', 'krak-grenade'], { note: '2 wargear cards', rules: ['command', 'commander', 'hold-the-line'] }),
        ],
      },
      weaponsFor('officer', 'Commander’s weapons', ['assault', 'command'], { option: 'officer', in: ['captain', 'colonel'] }),
      cardsFor('officer', 2, { option: 'officer', in: ['captain', 'chenkov'] }),
      cardsFor('officer', 3, { option: 'officer', in: ['colonel'] }),
      teams('guardsman', 0, 2, TEAM_HELP), guardExchange,
      { type: 'toggle', id: 'standard', label: 'Battle Standard', points: 35, rule: 'battle-standard' }, commLink,
      { type: 'attach', id: 'psyker', unit: 'psyker-hq', label: 'Primaris Psyker', max: 1 },
      { type: 'attach', id: 'nork', unit: 'nork', label: 'Nork Deddog', max: 1, help: 'The commander’s Ogryn bodyguard.' },
      veterans(), chimera,
    ],
  },
  {
    id: 'command-squad', name: 'Command Squad', band: 'command', points: 60, models: 5, tags: ['command-squad'],
    blurb: 'A Lieutenant and four Guardsmen. Each one lets you field up to three more squads.', source: 'Codex p77',
    profiles: [prof('Lieutenant', LIEUTENANT), prof('Guardsman', GUARD)],
    loadout: [load('officer', 'Lieutenant', 1, ['laspistol', 'sword'], 'carapace'), guardsmenAndLaunchers], rules: ['command', 'weapons-team'],
    options: [
      weaponsFor('officer', 'Lieutenant’s weapons', ['assault', 'command']), cardsFor('officer', 1), teams('guardsman', 0, 2, TEAM_HELP), guardExchange,
      commLink, { type: 'attach', id: 'psyker', unit: 'psyker', label: 'Primaris Psyker', max: 1 }, veterans(), chimera,
    ],
  },
  {
    id: 'rr-command', name: 'Rough Rider Command Squad', band: 'command', points: 115, models: 5, tags: ['rr-command'],
    blurb: 'A mounted officer and four riders. Led by Mogul Kamir, it becomes the army’s Command HQ.', source: 'Codex p77, p90',
    profiles: [prof('Guardsman', GUARD), HORSE],
    loadout: [load('guardsman', 'Guardsman', 4, ['hunting-lance', 'laspistol', 'chainsword', 'frag-grenade'], 'flak')], rules: ['cavalry', 'dispersed'],
    options: [
      {
        type: 'choice', id: 'officer', label: 'Officer', required: true,
        choices: [
          officer('lieutenant', 'Lieutenant', 0, LIEUTENANT, ['hunting-lance', 'laspistol', 'chainsword'], { note: '1 wargear card', rules: ['command'] }),
          officer('kamir', 'Captain Mogul Kamir', 29, HQ_CAPTAIN, ['hunting-lance', 'bolt-pistol', 'laspistol', 'frag-grenade', 'krak-grenade'], { note: 'Replaces the Command HQ. Price includes 22 points for his cards; no others allowed', cards: ['eye-falcon', 'crushing-arm'] }),
        ],
      },
      weaponsFor('officer', 'Lieutenant’s weapons', ['assault', 'command'], { option: 'officer', in: ['lieutenant'] }),
      cardsFor('officer', 1, { option: 'officer', in: ['lieutenant'] }),
      { type: 'toggle', id: 'unit-standard', label: 'Unit standard', points: 0, rule: 'unit-standard', help: 'Carried instead of one model’s hunting lance.' },
      veterans({ not: ['stealthy', 'street-fighters', 'slick-crew'] }),
    ],
  },
  {
    id: 'commissar', name: 'Commissar', band: 'command', points: 40, models: 1, blurb: 'Joins squads and steadies them with Leadership 10. One for each Command squad.', source: 'Codex p78',
    profiles: [prof('Commissar', '4 5 5 4 4 2 5 2 10')], loadout: [load('commissar', 'Commissar', 1, ['laspistol', 'sword'], 'none')], rules: ['immune-psychology', 'commissar-leaders'],
    options: [weaponsFor('commissar', 'Weapons', ['assault', 'command']), cardsFor('commissar', 2)],
  },
  psyker(true), psyker(false),
  {
    id: 'nork', name: 'Nork Deddog', band: 'command', points: 67, max: 1, hidden: true, models: 1, blurb: 'Ogryn bodyguard to the commander.', source: 'Codex p86',
    profiles: [prof('Nork', '6 5 4 5 5 3 5 2 9')], loadout: [load('nork', 'Nork', 1, ['ripper-gun', 'frag-grenade'], 'carapace')], rules: ['very-loyal', 'bodyguard'], options: [],
  },
  {
    id: 'macharius', name: 'Lord Commander Solar Macharius', band: 'command', points: 105, max: 1, models: 1, tags: ['special'],
    blurb: 'Takes command of the army. You still need a Command HQ.', source: 'Codex p83',
    profiles: [prof('Macharius', '4 6 6 4 4 4 6 4 10')], loadout: [load('hero', 'Macharius', 1, ['bolt-pistol', 'chainsword'], 'carapace')],
    rules: ['command', 'mach-leadership', 'hot-headed', 'mach-strategy'], options: [cardsFor('hero', 3)],
  },
  {
    id: 'yarrick', name: 'Commissar Yarrick', band: 'command', points: 170, max: 1, models: 1, tags: ['special'],
    blurb: 'May command the army unless Macharius is there. You still need a Command HQ.', source: 'Codex pp84-85',
    profiles: [prof('Yarrick', '4 6 6 4 4 3 6 3 10')], loadout: [load('hero', 'Yarrick', 1, ['storm-bolter', 'laspistol'], 'carapace')],
    rules: ['immune-psychology', 'yarrick-leaders', 'inspiration', 'iron-will'], fixedCards: ['battle-claw', 'force-field', 'bale-eye'], options: [],
  },
  {
    id: 'stumper', name: 'Stumper Muckstart', band: 'command', points: 45, max: 1, models: 1, tags: ['special'], blurb: 'Ratling sharpshooter who fights alone.', source: 'Codex p89',
    profiles: [prof('Stumper', '4 2 4 2 2 1 5 1 6')], loadout: [load('hero', 'Stumper', 1, ['needle-sniper-rifle'], 'flak')], rules: ['infiltration', 'trick-shot', 'killer-shot'], options: [],
  },
  {
    id: 'shaefer', name: 'Colonel Shaefer', band: 'command', ownBand: true, points: 110, max: 1, hidden: true, models: 1, blurb: 'Leads the penal squad. His points come from Command.', source: 'Codex pp88-89',
    profiles: [prof('Shaefer', '4 6 6 4 4 3 6 3 9')], loadout: [load('hero', 'Shaefer', 1, ['laspistol', 'sword'], 'carapace')], rules: [],
    options: [weaponsFor('hero', 'Weapons', ['assault', 'command']), cardsFor('hero', 3)],
  },
]

// ---- Battle line ----

const battle: Unit[] = [
  {
    id: 'guard-squad', name: 'Imperial Guard Squad', band: 'battle', points: 100, models: 10, tags: ['regimental', 'guard'],
    blurb: 'A Sergeant and nine Guardsmen. The backbone of the army.', source: 'Codex p79', profiles: [prof('Sergeant', GUARD), prof('Guardsman', GUARD)],
    loadout: [sergeant, load('guardsman', 'Guardsman', 9, ['lasgun', 'frag-grenade'], 'flak')], rules: ['weapons-team'], options: guardSquadOptions,
  },
  {
    id: 'heavy-squad', name: 'Heavy Weapons Squad', band: 'battle', points: 60, models: 6, tags: ['regimental', 'guard'],
    blurb: 'Six Guardsmen in three weapons teams.', source: 'Codex p79', profiles: [prof('Guardsman', GUARD)],
    loadout: [load('guardsman', 'Guardsman', 6, ['lasgun', 'frag-grenade'], 'flak')], rules: ['weapons-team'], options: [teams('guardsman', 3, 3, TEAM_HELP), veterans(), chimera],
  },
  {
    id: 'last-chancers', name: 'Colonel Shaefer’s Last Chancers', band: 'battle', points: 100, pointsNote: '100 + 110', max: 1, models: 10, tags: ['regimental', 'guard', 'special'],
    blurb: 'A penal squad with the normal squad options, led by Shaefer. The squad is Battle Line; Shaefer’s 110 points are Command.', source: 'Codex pp88-89',
    profiles: [prof('Sergeant', GUARD), prof('Penal trooper', GUARD)], loadout: [sergeant, load('guardsman', 'Penal trooper', 9, ['lasgun', 'frag-grenade'], 'flak')], rules: ['last-chancers', 'weapons-team'],
    options: [{ type: 'attach', id: 'colonel', unit: 'shaefer', label: 'Colonel Shaefer', min: 1, max: 1 }, ...guardSquadOptions],
  },
  {
    id: 'rough-riders', name: 'Rough Rider Squad', band: 'battle', points: 100, models: 5, tags: ['rr-squad'], blurb: 'A Sergeant and four lancers on warhorses.', source: 'Codex p80',
    profiles: [prof('Rough Rider', GUARD), HORSE], loadout: [load('rider', 'Rough Rider', 5, ['hunting-lance', 'laspistol', 'chainsword', 'frag-grenade'], 'flak')], rules: ['cavalry', 'dispersed'],
    options: [veterans({ not: ['stealthy', 'street-fighters', 'slick-crew'] })],
  },
  {
    id: 'storm-troopers', name: 'Storm Trooper Squad', band: 'battle', points: 130, models: 10, blurb: 'Ten elite troopers with hotshot packs. Always Veterans.', source: 'Codex p80',
    profiles: [prof('Storm Trooper', '4 3 3 3 3 1 3 1 8')],
    loadout: [load('sergeant', 'Sergeant', 1, ['hotshot-laspistol', 'sword', 'frag-grenade'], 'flak'), load('trooper', 'Storm Trooper', 9, ['hotshot-lasgun', 'frag-grenade'], 'flak')], rules: ['weapons-team'],
    options: [
      veterans({ required: true }), weaponsFor('sergeant', 'Sergeant’s weapons', ['assault']), teams('trooper', 0, 1, TEAM_HELP), special('trooper', 'Storm Trooper', 'hotshot-lasgun'),
      { type: 'toggle', id: 'krak', label: 'Krak grenades for the squad', points: 30, weapons: ['krak-grenade'] }, chimera,
    ],
  },
  {
    id: 'ogryns', name: 'Ogryn Squad', band: 'battle', points: 235, models: 5, blurb: 'Five huge, loyal brutes with ripper guns.', source: 'Codex p80',
    profiles: [prof('Ogryn', '6 4 3 5 5 3 4 2 8')], loadout: [load('ogryn', 'Ogryn', 5, ['ripper-gun', 'frag-grenade'], 'flak')], rules: ['fear'],
    options: [{ type: 'count', id: 'mesh', label: 'Mesh armour', points: 3, max: 5, help: '5+ save in place of flak.' }, veterans({ not: ['freedom-fighters', 'guerrillas', 'stealthy', 'slick-crew'] })],
  },
  {
    id: 'ratlings', name: 'Ratling Snipers', band: 'battle', points: 80, models: 5, blurb: 'Five sharpshooters with needle rifles.', source: 'Codex p80',
    profiles: [prof('Sniper', '4 2 4 2 2 1 5 1 6')], loadout: [load('sniper', 'Sniper', 5, ['needle-sniper-rifle'], 'flak')], rules: ['infiltration', 'dispersed'],
    options: [veterans({ not: ['slick-crew'], prices: { crazed: 50, grizzled: 30 } })],
  },
  {
    id: 'sentinels', name: 'Sentinel Squadron', band: 'battle', points: 0, pointsNote: '75 each', models: 0, tags: ['squadron'], blurb: 'One to three scout walkers with assault cannons.', source: 'Codex p81',
    profiles: [], loadout: [], rules: [], options: [{ type: 'attach', id: 'walkers', unit: 'sentinel', label: 'Sentinel', min: 1, max: 3 }],
  },
  {
    id: 'sentinel', name: 'Sentinel', band: 'battle', points: 75, hidden: true, models: 1, tags: ['vehicle', 'walker', 'exposed'], blurb: 'One-man walker.', source: 'Codex p81',
    profiles: [prof('Sentinel', '8 3 3 4 – – 3 2 7')], loadout: [load('crew', 'Sentinel', 1, ['assault-cannon'])], datafax: 'sentinel', rules: ['reserves'], options: [vehicleCards],
  },
  vehicle('leman-russ', 'Leman Russ Battle Tank', 205, ['battlecannon', 'lascannon', 'heavy-bolter', 'heavy-bolter'], 'The Guard’s main battle tank.', {
    defender: true, rules: ['barrage'],
    options: [
      { type: 'toggle', id: 'tank-commander', label: 'Tank Commander', points: 10, rule: 'tank-commander', extra: true, help: 'White Dwarf 178' },
      { ...cardsFor('crew', 1, { option: 'tank-commander', in: ['on'] }), label: 'Tank Commander’s card' },
      { type: 'toggle', id: 'crew-carapace', label: 'Carapace armour for the crew', points: 15, extra: true, help: 'White Dwarf 178. 4+ save.' },
    ],
  }),
  vehicle('demolisher', 'Leman Russ Demolisher', 190, ['demolisher-cannon', 'lascannon'], 'Siege tank with a short-ranged, devastating cannon. Sponsons cost extra.', {
    defender: true,
    options: [{
      type: 'choice', id: 'sponsons', label: 'Sponson weapons', required: true,
      choices: [
        { id: 'hb', name: '2 heavy bolters', points: 30, weapons: ['heavy-bolter', 'heavy-bolter'] },
        { id: 'hpg', name: '2 heavy plasma guns', points: 60, weapons: ['heavy-plasma-gun', 'heavy-plasma-gun'] },
        { id: 'mm', name: '2 multi-meltas', points: 90, weapons: ['multimelta', 'multimelta'] },
      ],
    }],
  }),
  vehicle('hellhound', 'Hellhound', 165, ['inferno-cannon', 'heavy-bolter'], 'Flame tank for clearing infantry. Causes fear.', { defender: true, rules: ['fear'] }),
  vehicle('basilisk', 'Basilisk', 175, ['earthshaker', 'heavy-bolter'], 'Long-range mobile artillery.', { rules: ['barrage'] }),
  vehicle('griffon', 'Griffon', 140, ['heavy-mortar', 'heavy-bolter'], 'Heavy mortar carrier.', { tags: ['exposed'], rules: ['barrage'] }),
  vehicle('chimera', 'Chimera', 140, ['multilaser', 'heavy-bolter', 'storm-bolter', 'lasgun'], 'Armoured carrier on its own. To mount a squad, add it from the squad instead.', {
    defender: true, options: [{ type: 'toggle', id: 'crew-carapace', label: 'Carapace armour for the crew', points: 9, extra: true, help: 'White Dwarf 186. 4+ save.' }],
  }),
  {
    id: 'demolition-team', name: 'Demolition Team', band: 'battle', points: 85, max: 2, extra: true, models: 2, blurb: 'Two sappers who rig terrain to blow.', source: 'Citadel Journal 26',
    profiles: [prof('Sergeant', '4 3 3 3 3 2 3 1 8'), prof('Trooper', '4 3 3 3 3 2 3 1 8')],
    loadout: [load('sergeant', 'Sergeant', 1, ['laspistol', 'sword', 'melta-bomb', 'frag-grenade'], 'flak'), load('trooper', 'Trooper', 1, ['lasgun', 'melta-bomb', 'frag-grenade'], 'flak')],
    rules: ['dispersed', 'infiltration', 'demolitions'], options: [weaponsFor('sergeant', 'Sergeant’s weapons', ['assault'])],
  },
]

const squadChimera: Unit = { ...battle.find(u => u.id === 'chimera')!, id: 'squad-chimera', name: 'Chimera', hidden: true, blurb: 'Carries the squad.', tags: ['vehicle', 'carrier'] }

// ---- Organisation (codex pp. 72-73, 76-79) ----

const isKamir = (e: Entry) => e.unit === 'rr-command' && selChoice(e, 'officer') === 'kamir'
function tally(ctx: ArmyContext) {
  const top = ctx.army.entries.flatMap(e => { const u = ctx.unit(e.unit); return u ? [{ e, tags: u.tags ?? [], band: u.band }] : [] })
  const footCommand = top.filter(t => t.tags.includes('command-squad'))
  const riderCommand = top.filter(t => t.tags.includes('rr-command'))
  const guard = top.filter(t => t.tags.includes('guard'))
  const riders = top.filter(t => t.tags.includes('rr-squad'))
  const lineUnits = top.filter(t => t.band === 'battle').length

  // Each Command squad supports three squads; anything beyond that is an additional unit. The codex wants those three
  // to share its regiment, but regiments are free to choose and cost nothing, so a list can always be read as legal.
  const regimental = Math.min(riders.length, riderCommand.length * 3) + Math.min(guard.length, footCommand.length * 3)
  return {
    hqs: top.filter(t => t.tags.includes('hq') || isKamir(t.e)), footCommand, riderCommand, guard, riders, regimental,
    regimentalMax: (footCommand.length + riderCommand.length) * 3, additional: lineUnits - regimental,
    commissars: top.filter(t => t.e.unit === 'commissar'),
  }
}

function structure(ctx: ArmyContext): StructureRow[] {
  const t = tally(ctx)
  const rows: StructureRow[] = [
    { label: 'Command HQ', used: t.hqs.length, max: 1, help: 'Exactly one: a Captain or Colonel, or a Rough Rider Command Squad led by Mogul Kamir.' },
    { label: 'Command squads', used: t.footCommand.length, max: t.guard.length, help: 'Including the HQ, no more Command squads than Guard and Heavy Weapons squads.' },
    { label: 'Regimental squads', used: t.regimental, max: t.regimentalMax, help: 'Up to three Guard or Heavy Weapons squads per Command squad or HQ.' },
    { label: 'Additional units', used: t.additional, max: t.regimental, help: 'One of any type for each regimental squad: Ogryns, tanks, Storm Troopers, further Guard squads...' },
    { label: 'Commissars', used: t.commissars.length, max: t.footCommand.length + t.riderCommand.length, help: 'No more than Command squads, HQ included.' },
  ]
  if (t.riderCommand.length) rows.push({ label: 'Rough Rider Command', used: t.riderCommand.length, max: t.riders.length, help: 'No more Rough Rider Command Squads than Rough Rider Squads.' })
  return rows
}

function validate(ctx: ArmyContext): Issue[] {
  const t = tally(ctx)
  const out: Issue[] = []
  const err = (text: string, ref: string, entry?: string) => out.push({ level: 'error', text, ref, entry })
  if (!t.hqs.length) err('The army needs a Command HQ.', 'Codex p76')
  if (t.hqs.length > 1) err(`Only one Command HQ is allowed; the army has ${t.hqs.length}.`, 'Codex p76', t.hqs[1].e.id)
  if (t.footCommand.length > t.guard.length) err(`${t.footCommand.length} Command squads (HQ included) need at least as many Guard or Heavy Weapons squads; there ${t.guard.length === 1 ? 'is' : 'are'} ${t.guard.length}.`, 'Codex p77')
  if (t.riderCommand.length > t.riders.length) err(`${t.riderCommand.length} Rough Rider Command Squad(s) need at least as many Rough Rider Squads; there ${t.riders.length === 1 ? 'is' : 'are'} ${t.riders.length}.`, 'Codex p77')
  if (t.additional > t.regimental) err(`${t.additional} additional units, but only ${t.regimental} regimental squad${t.regimental === 1 ? '' : 's'} to support them.`, 'Codex pp72-73')
  if (t.commissars.length > t.footCommand.length + t.riderCommand.length) err(`More Commissars than Command squads.`, 'Codex p78', t.commissars.at(-1)!.e.id)

  return out
}

export const imperialGuard: Faction = {
  id: 'imperial-guard', name: 'Imperial Guard', listName: 'Codex: Imperial Guard', source: 'Codex: Imperial Guard, November 1995', 
  strategy: ({ army }) => `2${army.entries.some(e => e.unit === 'macharius') ? ' (D6 for first turn with Macharius)' : ''}`, datafaxUrl: 'https://2ed1993.com/datafaxes/imperial-guard',
  bands: [
    { id: 'command', name: 'Command', maxPct: 50 },
    { id: 'battle', name: 'Battle Line', minPct: 25 },
    { id: 'support', name: 'Support', maxPct: 25, note: 'Allies only. They’ll be added with their own army lists.' },
  ],
  starter: ['command-hq', 'guard-squad'],
  lists: {
    assault: {
      id: 'assault', name: 'Assault weapons',
      items: ([['chainsword', 2], ['power-sword', 6], ['sword', 1], ['axe', 1], ['autopistol', 1], ['bolt-pistol', 2], ['hand-flamer', 6], ['laspistol', 1], ['plasma-pistol', 4], ['shotgun', 1]] as [string, number][]).map(([weapon, points]) => ({ weapon, points })),
    },
    special: { id: 'special', name: 'Special weapons', single: true, items: ([['flamer', 7], ['grenade-launcher', 10], ['meltagun', 6], ['plasma-gun', 6]] as [string, number][]).map(([weapon, points]) => ({ weapon, points })) },
    heavy: { id: 'heavy', name: 'Heavy weapons', single: true, items: ([['autocannon', 16], ['heavy-bolter', 10], ['lascannon', 30], ['missile-launcher', 30], ['mortar', 20]] as [string, number][]).map(([weapon, points]) => ({ weapon, points })) },
    command: { id: 'command', name: 'Command weapons', items: ([['boltgun', 3], ['frag-grenade', 2], ['krak-grenade', 3], ['lasgun', 2], ['hotshot-lasgun', 3], ['hotshot-laspistol', 2], ['power-fist', 10]] as [string, number][]).map(([weapon, points]) => ({ weapon, points })) },
  },
  units: [...command, ...battle, squadChimera],
  structure, validate,
}
