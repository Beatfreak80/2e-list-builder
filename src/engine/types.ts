// The faction data model. Nothing in here knows about any particular army:
// a new faction is a new file in src/data/factions built from these types.

export type Stats = { M: string; WS: string; BS: string; S: string; T: string; W: string; I: string; A: string; Ld: string }

export interface Profile { name: string; stats: Stats }

/** What one kind of model in a unit carries before any options are bought. */
export interface Loadout {
  /** Key that options refer to, e.g. "guardsman". */
  who: string
  name: string
  count: number
  weapons: string[]
  armour?: string
}

export interface Choice {
  id: string
  name: string
  points: number
  note?: string
  /** Extra profile and loadout that come with this choice (e.g. Colonel vs Captain). */
  profile?: Profile
  loadout?: Loadout
  weapons?: string[]
  rules?: string[]
  /** Cards that come with this choice, charged on top of `points`. */
  cards?: string[]
  /** Cards that come with this choice and are already in its price. */
  includedCards?: string[]
}

/** Only offer an option while another option has one of these values (a toggle that is on counts as 'on'). */
export interface When { option: string; in: string[] }

interface OptionBase { id: string; label: string; help?: string; when?: When; extra?: boolean }

/** Pick one from a list. */
export interface ChoiceOption extends OptionBase { type: 'choice'; choices: Choice[]; required?: boolean; noDefault?: boolean }

/** On or off. */
export interface ToggleOption extends OptionBase { type: 'toggle'; points: number; who?: string; weapons?: string[]; rule?: string; needs?: 'weaponTeam' }

/** How many models take an upgrade, at a price each. */
export interface CountOption extends OptionBase { type: 'count'; points: number; max: number }

/** How many models are in a squad bought by the model. The same loadout is repeated for each. */
export interface SizeOption extends OptionBase { type: 'size'; who: string; name: string; points: number; min: number; max: number }

/** Any combination of weapons for a single model. */
export interface WeaponsOption extends OptionBase { type: 'weapons'; who: string; lists: string[] }

/** Models taken out of the squad and re-equipped: weapons teams, special weapon troopers. */
export interface GroupOption extends OptionBase {
  type: 'group'
  who: string
  groupName: string
  lists: string[]
  models: number
  max: number
  min?: number
  /** Weapon handed in, if the new one replaces it. */
  replaces?: string
  /** More than one weapon allowed per model (assault weapons). */
  multi?: boolean
}

/** Wargear cards for a character, or vehicle cards for a vehicle. */
export interface CardsOption extends OptionBase { type: 'cards'; deck: 'wargear' | 'vehicle'; who?: string; max?: number }

/** Other units bought as part of this one: a Chimera, a Psyker, Sentinels in a squadron. */
export interface AttachOption extends OptionBase { type: 'attach'; unit: string; min?: number; max: number }

export type UnitOption =
  | ChoiceOption | ToggleOption | CountOption | SizeOption | WeaponsOption | GroupOption | CardsOption | AttachOption

export interface Unit {
  id: string
  name: string
  band: string
  points: number
  /** Shown next to the price when options change it, e.g. "from". */
  pointsNote?: string
  blurb: string
  source: string
  max?: number
  /** Never listed on its own; only bought through an attach option. */
  hidden?: boolean
  /** White Dwarf / Citadel Journal content, off unless the army allows it. */
  extra?: boolean
  /** Attached units normally spend from the parent's band; this keeps their own. */
  ownBand?: boolean
  tags?: string[]
  models: number
  profiles: Profile[]
  loadout: Loadout[]
  options: UnitOption[]
  rules: string[]
  /** Cards the unit must carry, charged on top of `points`. */
  fixedCards?: string[]
  datafax?: string
}

export interface WeaponProfile { name?: string; range?: string; hit?: string; S: string; D: string; save: string; ap: string }
export interface Weapon { id: string; name: string; kind: string; traits: string[]; profiles: WeaponProfile[]; note?: string }

export interface Card {
  id: string
  name: string
  points: number
  deck: 'wargear' | 'vehicle'
  rarity?: 'Uncommon' | 'Rare' | 'Unique'
  source: string
  text: string
  /** Shown but not offered: belongs to a named character. */
  bearer?: string
  /** Offered only to these units, e.g. "Necron Lord only". */
  onlyFor?: { units: string[]; name: string }
  /** Factions that may use it; any army if left out. */
  armies?: string[]
  psykerOnly?: boolean
  field?: boolean
  oneUse?: boolean
  /** Cards that cannot be carried together with this one. */
  notWith?: string[]
  weapon?: string
  /** Vehicle cards: price is per weapon, up to this many. */
  perWeapon?: boolean
  notTags?: string[]
  needsTags?: string[]
  needsWeapon?: string[]
}

export interface Rule { id: string; name: string; text: string }

export interface Datafax {
  id: string
  name: string
  type: string
  /** Movement in words, for vehicles without the usual three speeds. */
  move?: string
  slow?: string
  combat?: string
  fast?: string
  ram: string
  crew: string
  transport?: string
  weapons: { id: string; name?: string; count?: number; mount: string }[]
  /** Dice used for the hit location, D6 unless given. */
  die?: string
  /** `side` is left out when every shot counts as hitting the front. */
  armour: { roll: string; location: string; front: string; side?: string }[]
}

export interface ListItem { weapon: string; points: number }
export interface WeaponList { id: string; name: string; single?: boolean; items: ListItem[] }
export interface Band { id: string; name: string; minPct?: number; maxPct?: number; note?: string }

export interface StructureRow { label: string; used: number; max: number; help: string }

export interface Faction {
  id: string
  name: string
  listName: string
  source: string
  /** The strategy rating as printed on the roster. */
  strategy: (ctx: ArmyContext) => string
  bands: Band[]
  /** The unit every new army should start with. */
  starter?: string[]
  lists: Record<string, WeaponList>
  units: Unit[]
  /** Rules that apply to the whole army. */
  rules?: string[]
  /** Set when the codex itself limits cards by rarity (one each of Rare and Unique). Holds the page reference. */
  rarityLimits?: string
  /** The army leaves the table once this share or less of the models with the rule remain. */
  phaseOut?: { rule: string; pct: number }
  /** Where to find vehicle damage tables online. */
  datafaxUrl?: string
  /** Organisation limits particular to this army list. */
  structure?: (ctx: ArmyContext) => StructureRow[]
  validate?: (ctx: ArmyContext) => Issue[]
}

// ---- What the player has chosen ----

export type Selection =
  | string            // choice
  | boolean           // toggle
  | number            // count
  | string[]          // weapons
  | string[][]        // group
  | Record<string, number> // cards: id -> quantity
  | Entry[]           // attach

export interface Entry {
  id: string
  unit: string
  name?: string
  sel: Record<string, Selection>
}

export interface Army {
  id: string
  name: string
  faction: string
  limit: number
  notes?: string
  /** 'once': each card goes to one character only (codex). 'rarity': limits follow the card's rarity. */
  cardRule: 'once' | 'rarity'
  extras: boolean
  entries: Entry[]
  created: number
  updated: number
}

export interface Issue { level: 'error' | 'note'; text: string; entry?: string; ref?: string }

export interface ArmyContext { army: Army; faction: Faction; unit: (id: string) => Unit | undefined }
