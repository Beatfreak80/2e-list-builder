import type { Weapon, WeaponProfile } from '../engine/types.ts'

const p = (range: string, hit: string, S: string, D: string, save: string, ap: string, name?: string): WeaponProfile => ({ range, hit, S, D, save, ap, name })
const cc = (S: string, D: string, save: string, ap: string, name?: string): WeaponProfile => ({ S, D, save, ap, name })
const w = (id: string, name: string, kind: string, traits: string[], profiles: WeaponProfile[], note?: string): Weapon => ({ id, name, kind, traits, profiles, note })

const THROW = 'S×2 + 2"'

export const weapons: Weapon[] = [
  // Close combat
  w('axe', 'Axe', 'Close combat', ['Close combat'], [cc('User', '1', '–', 'S+D6')]),
  w('chainsword', 'Chainsword', 'Close combat', ['Close combat', 'Parry'], [cc('4', '1', '-1', '2D6+4')]),
  w('hunting-lance', 'Hunting lance', 'Close combat', ['Close combat', 'Mounted only'], [cc('6', '1', '-2', 'D6+D12+6')], 'First round of combat only, then discarded. +2 combat score if charging.'),
  w('power-fist', 'Power fist', 'Close combat', ['Close combat'], [cc('8', '1', '-5', 'D6+D20+8')]),
  w('power-sword', 'Power sword', 'Close combat', ['Close combat', 'Parry'], [cc('5', '1', '-3', '2D6+5')]),
  w('sword', 'Sword', 'Close combat', ['Close combat', 'Parry'], [cc('User', '1', '–', 'S+D6')]),
  w('bale-eye', 'Bale Eye', 'Close combat', ['Close combat'], [cc('4', '1', '-1', '2D6+4')], 'Hits one model fighting Yarrick automatically at the start of each hand-to-hand phase.'),
  w('battle-claw', 'Battle Claw', 'Close combat', ['Close combat'], [cc('8', '1', '-5', 'D6+D20+8')]),
  w('force-axe', 'Force axe', 'Close combat', [], [cc('User+Mastery', '1', '*', 'S+D6')], 'Stores 1 Force card; spend it for +3 Strength and a -3 save.'),
  w('force-rod', 'Force rod', 'Close combat', [], [cc('User+Mastery', '1', '*', 'S+D6')], 'Stores up to 3 Force cards.'),
  w('force-sword', 'Force sword', 'Close combat', ['Parry'], [cc('User+Mastery', '1', '*', 'S+D6')], 'Stores 1 Force card; spend it for +2 Strength and a -2 save.'),
  w('digital-lasers', 'Digital lasers', 'Close combat', ['Close combat'], [cc('3', '1', '-1', 'D6+3')], 'Three shots as combat begins, before attack dice are rolled.'),
  w('warscythe', 'Warscythe', 'Close combat', ['Close combat', 'Parry'], [cc('User+1', 'D3', 'No save', 'Automatic')], 'Uses two hands. The gun built into it can still be fired.'),
  w('ctan-phase-sword', 'C’tan phase sword', 'Close combat', ['Close combat', 'Parry'], [cc('User', '1', 'No save', '2D6+5')], 'Only a dodge or Displacer Field can save.'),
  w('necron-claws', 'Claws', 'Close combat', [], [], 'The codex gives no weapon profile: fight with the model’s own characteristics.'),
  w('claws-barbed-tail', 'Claws and barbed tail', 'Close combat', [], [], 'The codex gives no weapon profile: fight with the model’s own characteristics.'),
  w('nightbringer-scythe', 'Scythe', 'Close combat', [], [], 'Does not change the Nightbringer’s profile in combat.'),
  w('no-weapons', 'No weapons', 'Close combat', [], [], 'Fights normally in hand-to-hand combat.'),
  // Pistols
  w('autopistol', 'Autopistol', 'Pistol', ['Close combat'], [p('0-8 / 8-16', '+2 / –', '3', '1', '–', 'D6+3')]),
  w('bolt-pistol', 'Bolt pistol', 'Pistol', ['Close combat'], [p('0-8 / 8-16', '+2 / –', '4', '1', '-1', 'D6+4')]),
  w('hand-flamer', 'Hand flamer', 'Pistol', ['Close combat', 'Template', 'Catch on fire'], [p('Small flamer template', '–', '4', '1', '-2', 'D6+4')]),
  w('hotshot-laspistol', 'Laspistol with hotshot pack', 'Pistol', ['Close combat'], [p('0-8 / 8-16', '+2 / -1', '4', '1', '–', 'D6+3')]),
  w('laspistol', 'Laspistol', 'Pistol', ['Close combat'], [p('0-8 / 8-16', '+2 / -1', '3', '1', '–', 'D6+3')]),
  w('plasma-pistol', 'Plasma pistol', 'Pistol', ['Close combat', 'Recharge'], [p('0-6 / 6-18', '+2 / -1', '6', '1', '-1', 'D6+6')]),
  w('mc-bolt-pistol', 'Master-crafted bolt pistol', 'Pistol', ['Close combat'], [p('0-12 / 12-24', '+2 / +1', '4', '1', '-1', 'D6+4')]),
  w('mc-plasma-pistol', 'Master-crafted plasma pistol', 'Pistol', ['Close combat', 'Sustained fire 1'], [p('0-8 / 8-24', '+2 / -1', '6', '1', '-1', 'D6+6')], 'No turn needed to recharge.'),
  // Basic
  w('boltgun', 'Boltgun', 'Basic', [], [p('0-12 / 12-24', '+1 / –', '4', '1', '-1', 'D6+4')]),
  w('lasgun', 'Lasgun', 'Basic', [], [p('0-12 / 12-24', '+1 / –', '3', '1', '-1', 'D6+3')]),
  w('hotshot-lasgun', 'Lasgun with hotshot pack', 'Basic', [], [p('0-12 / 12-24', '+1 / –', '4', '1', '-1', 'D6+3')]),
  w('needle-sniper-rifle', 'Needle sniper rifle', 'Basic', ['Needle'], [p('0-16 / 16-32', '+1 / –', '3', '1', '-1', 'D6+3')]),
  w('ripper-gun', 'Ripper gun', 'Basic', ['Sustained fire 2'], [p('0-6 / 6-12', 'Auto / -2', '4', '1', '–', 'D6+4')]),
  w('shotgun', 'Shotgun', 'Basic', [], [p('0-4 / 4-18', '– / -1', '4', '1', '–', 'D6+4', 'Solid'), p('0-4 / 4-18', '– / -1', '3', '1', '–', 'D6+3', 'Scatter')], 'Solid shot: knockback. Scatter shot: 1" blast.'),
  w('storm-bolter', 'Storm bolter', 'Basic', ['Sustained fire 1'], [p('0-12 / 12-24', '+1 / –', '4', '1', '-1', 'D6+4')]),
  w('flamer', 'Flamer', 'Special', ['Template', 'Catch on fire'], [p('Medium flamer template', '–', '4', '1', '-2', 'D6+4')]),
  w('grenade-launcher', 'Grenade launcher', 'Special', [], [p('0-20 / 20-60', '– / -1', '3', '1', '-1', 'D6+3', 'Frag, 2" blast'), p('0-20 / 20-60', '– / -1', '6', 'D6', '-3', '2D6+6', 'Krak')]),
  w('meltagun', 'Meltagun', 'Special', [], [p('0-6 / 6-12', '+1 / –', '8', 'D6', '-4', '2D6+8')]),
  w('plasma-gun', 'Plasma gun', 'Special', ['Sustained fire 1', 'Recharge'], [p('0-6 / 6-24', '+1 / –', '7', '1', '-2', 'D6+7')]),
  w('combi-weapon', 'Combi-weapon', 'Special', [], [
    p('0-12 / 12-24', '+1 / –', '4', '1', '-1', 'D6+4', 'Boltgun'), p('Medium flamer template', '–', '4', '1', '-2', 'D6+4', 'or Flamer'),
    p('0-6 / 6-12', '+1 / –', '8', 'D6', '-4', '2D6+8', 'or Meltagun'), p('0-6 / 6-24', '+1 / –', '7', '1', '-2', 'D6+7', 'or Plasma gun'),
  ], 'A boltgun paired with one other weapon, fixed before the game. Fire one barrel, or both at the same target at -1 to hit.'),
  w('psycannon', 'Psycannon', 'Special', ['Sustained fire 1'], [p('0-8 / 8-16', '+2 / +1', '4', '1', '-2', 'D6+4')], 'Wounds psykers and daemons automatically; they also lose a random power. Daemons get no save.'),
  w('aux-grenade-launcher', 'Auxiliary grenade launcher', 'Special', [], [p('0-6 / 6-12', '– / -1', '3', '1', '-1', 'D6+3', 'Frag'), p('0-6 / 6-12', '– / -1', '6', 'D6', '-3', '2D6+6', 'Krak')]),
  w('gauss-flayer', 'Gauss flayer', 'Basic', ['Metal flayer'], [p('0-6 / 6-24', '+1 / –', '4', '1', '-2', 'D6+4')]),
  w('gauss-blaster', 'Gauss blaster', 'Basic', ['Sustained fire 1', 'Metal flayer'], [p('0-8 / 8-16', '+1 / –', '4', '1', '-2', 'D6+4')], 'Ignores Jam results.'),
  w('synaptic-disintegrator', 'Synaptic disintegrator', 'Basic', ['Metal flayer'], [p('0-12 / 12-24', '+1 / –', '4', '1', '-1', 'D6+4')], 'Wounds living targets on a 4+ whatever their Toughness. Strength 4 against daemons, vehicles and other non-living targets.'),
  w('staff-of-light', 'Staff of Light', 'Basic', ['Close combat'], [p('0-6 / 6-12', '+1 / –', '5', 'D3', '-2', 'D6+D3+5')], 'Same profile shooting or in hand-to-hand combat.'),
  w('particle-projector', 'Particle projector', 'Basic', ['Close combat'], [p('0-6 / 6-12', '+1 / –', '5', 'D3', '-2', 'D6+D3+5')], 'Equivalent to a Staff of Light.'),
  w('gauntlet-flamer', 'Gauntlet of Fire', 'Special', ['Template', 'Catch on fire'], [p('Flamer template', '–', '4', '1', '-2', 'D6+5')]),
  w('lightning-arc', 'Lightning arc', 'Special', [], [p('0-6 / 6-12', '–', '9', 'D6', '-6', '2D6+9')]),
  w('mantle-lightning', 'Lightning (Mantle of the Stormlord)', 'Special', [], [p('Anywhere', '5+ always', '8', '1', '-2', 'D6+8')], 'D3 hits.'),
  // Heavy
  w('gauss-cannon', 'Gauss cannon', 'Heavy', ['Metal flayer'], [p('0-12 / 12-36', '+1 / –', '6', 'D6', '-3', '2D6+6')]),
  w('heavy-gauss-cannon', 'Heavy gauss cannon', 'Heavy', ['1½" blast', 'Metal flayer'], [p('0-20 / 20-40', '+1 / –', '9', '2D6', '-6', '3D6+9')]),
  w('autocannon', 'Autocannon', 'Heavy', ['Sustained fire 1', 'Move or fire'], [p('0-20 / 20-72', '–', '8', 'D6', '-3', '2D6+8')]),
  w('heavy-bolter', 'Heavy bolter', 'Heavy', ['Sustained fire 2', 'Move or fire', 'Hellfire'], [p('0-20 / 20-40', '–', '5', 'D4', '-2', 'D6+D4+5', 'Standard'), p('0-20 / 20-40', '–', '–', 'D6', '-2', 'D6+5', 'Hellfire')]),
  w('heavy-flamer', 'Heavy flamer', 'Heavy', ['Template', 'Catch on fire'], [p('Large flamer template', '–', '5', '1', '-3', 'D6+5')]),
  w('heavy-plasma-gun', 'Heavy plasma gun', 'Heavy', ['1½" blast', 'Move or fire'], [p('0-20 / 20-40', '–', '7', 'D4', '-2', 'D6+D4+7', 'Low energy'), p('0-20 / 20-72', '–', '10', 'D10', '-6', 'D6+D10+10', 'Maximum')], 'Needs one turn to recharge after firing on maximum.'),
  w('lascannon', 'Lascannon', 'Heavy', ['Move or fire'], [p('0-20 / 20-60', '–', '9', '2D6', '-6', '3D6+9')]),
  w('missile-launcher', 'Missile launcher', 'Heavy', ['Move or fire'], [p('0-20 / 20-72', '–', '4', '1', '-1', 'D6+4', 'Frag, 2" blast'), p('0-20 / 20-72', '–', '8', 'D10', '-6', 'D6+D10+8', 'Krak')]),
  w('mortar', 'Mortar', 'Heavy', ['2" blast', 'Move or fire', 'Guess range'], [p('Guess 12-60', '–', '4', '1', '-1', 'D6+4')]),
  w('multilaser', 'Multilaser', 'Heavy', ['Sustained fire 3', 'Move or fire'], [p('0-20 / 20-60', '+1 / –', '6', 'D4', '-1', 'D6+D4+6')]),
  w('multimelta', 'Multi-melta', 'Heavy', ['2" blast', 'Move or fire'], [p('0-12 / 12-24', '+1 / –', '8', '2D12', '-4', 'D6+2D12+8')]),
  w('assault-cannon', 'Assault cannon', 'Heavy', ['Sustained fire 3'], [p('0-12 / 12-32', '+1 / –', '8', 'D10', '-3', 'D6+D10+8')]),
  // Vehicle
  w('battlecannon', 'Battle cannon', 'Vehicle', ['2" blast'], [p('0-20 / 20-72', '–', '8', '2D6', '-3', '3D6+8')]),
  w('demolisher-cannon', 'Demolisher cannon', 'Vehicle', ['3" blast'], [p('0-12 / 12-24', '–', '10', '2D6', '-3', '3D6+10')]),
  w('earthshaker', 'Earthshaker', 'Vehicle', ['2" blast'], [p('0-20 / 20-150', '–', '8', '2D6', '-3', '3D6+8')]),
  w('heavy-mortar', 'Heavy mortar', 'Vehicle', ['Guess range'], [p('Guess 12-48', '–', '3', '1', '-1', 'D6+3', 'Frag, 3" blast'), p('Guess 12-48', '–', '5', 'D3', '-3', 'D6+D3+5', 'Inferno, 2" blast'), p('Guess 12-48', '–', '8', 'D10', '-4', 'D6+D10+8', 'Melta, 1" blast')]),
  w('inferno-cannon', 'Inferno cannon', 'Vehicle', ['Template', 'Catch on fire'], [p('Artillery dice + large flamer template', '–', '6', 'D6', '-4', '2D6+6')]),
  w('auto-launcher-frag', 'Auto-launcher (frag)', 'Vehicle', ['2" blast'], [p('6', 'Auto', '3', '1', '-1', 'D6+3')]),
  w('auto-launcher-blind', 'Auto-launcher (blind)', 'Vehicle', ['2" blast', 'Blind smoke'], [p('6', 'Auto', '*', '*', '*', '*')]),
  w('frag-defender', 'Frag defender rounds', 'Vehicle', ['Defender'], [p('Base contact', 'Auto', '4', '1', '-1', 'D6+4')], 'Two uses per battle.'),
  w('hunter-killer', 'Hunter-killer missile', 'Vehicle', [], [p('Any', '3+ always', '8', '2D10', '-6', 'D6+2D10+8')], 'One shot. Vehicles, Dreadnoughts and buildings only.'),
  w('gauss-flux-arc', 'Gauss flux arc projectors', 'Vehicle', ['Metal flayer'], [p('12', 'Auto', '5', '1', '-2', 'D6+5')], 'D6 hits on every enemy unit within range, each Necron shooting phase.'),
  // Grenades
  w('frag-grenade', 'Frag grenades', 'Grenade', ['2" blast'], [p(THROW, '–', '3', '1', '-1', 'D6+3')]),
  w('krak-grenade', 'Krak grenades', 'Grenade', [], [p(THROW, '-1', '6', 'D6', '-3', '2D6+6')]),
  w('melta-bomb', 'Melta bombs', 'Grenade', [], [p('Placed by hand', '–', '8', 'D6', '-4', 'D6+D20+8')], 'Placed by hand on a vehicle, Dreadnought or building; never thrown.'),
  w('rad-grenade', 'Rad grenades', 'Grenade', [], [p(THROW, '–', 'D6+D4', '1', '-3', '2D6+D4')]),
]

const byId = new Map(weapons.map(x => [x.id, x]))
export const weaponById = (id: string) => byId.get(id)
export const weaponName = (id: string) => byId.get(id)?.name ?? id

export const traits: Record<string, string> = {
  'Close combat': 'Can be used in hand-to-hand combat.',
  Parry: 'Force an opponent to re-roll one Attack dice.',
  'Mounted only': 'Only for models on a mount.',
  Template: 'Uses a flamer template rather than a roll to hit.',
  'Catch on fire': 'A model that survives a hit catches fire on a 4+.',
  Recharge: 'Cannot fire in the turn after it is fired.',
  Needle: 'Living targets take a save; if it fails they are wounded with no Damage roll. Daemons and Tyranids are immune.',
  'Sustained fire 1': 'Roll up to 1 Sustained Fire dice.',
  'Sustained fire 2': 'Roll up to 2 Sustained Fire dice.',
  'Sustained fire 3': 'Roll up to 3 Sustained Fire dice.',
  'Move or fire': 'Infantry may move or fire it in a turn, not both.',
  Hellfire: 'Hellfire shells wound living targets on a 2+. Against anything else, use the standard shell.',
  'Guess range': 'Declare a direction and distance before measuring, then roll Scatter and Artillery dice.',
  'Blind smoke': 'Leaves a cloud that blocks line of sight.',
  'Metal flayer': 'Each 6 rolled on a D6 for armour penetration adds another D6.',
  Defender: 'Hits every model touching the vehicle, at any time, even in hand-to-hand combat.',
}

export const armour: Record<string, { name: string; save: string }> = {
  none: { name: 'No armour', save: '–' },
  flak: { name: 'Flak', save: '6+ (5+ vs blast)' },
  mesh: { name: 'Mesh', save: '5+' },
  carapace: { name: 'Carapace', save: '4+' },
  // Necrons have no named armour, only a save.
  'save-2': { name: '', save: '2+' },
  'save-3': { name: '', save: '3+' },
  necrodermis: { name: 'Necrodermis', save: '4+ unmodified save' },
}
