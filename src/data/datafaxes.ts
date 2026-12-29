import type { Datafax } from '../engine/types.ts'

const loc = (roll: string, location: string, front: string, side?: string) => ({ roll, location, front, side })

const SKIMMER = { type: 'Skimmer', slow: '8"', combat: '20"', fast: '30"', ram: 'S5, D4 damage, -5 save' }

export const datafaxes: Datafax[] = [
  {
    id: 'destroyer', name: 'Necron Destroyer', ...SKIMMER, crew: '1 Necron Warrior, 2+ save', weapons: [{ id: 'gauss-cannon', mount: 'Front, 90°' }],
    armour: [loc('1-2', 'Necron Warrior', '–', '–'), loc('3-6', 'Destroyer', '12', '12')],
  },
  {
    id: 'heavy-destroyer', name: 'Necron Heavy Destroyer', ...SKIMMER, crew: '1 Immortal, 2+ save', weapons: [{ id: 'heavy-gauss-cannon', mount: 'Front, 90°' }],
    armour: [loc('1-2', 'Immortal', '–', '–'), loc('3-6', 'Heavy Destroyer', '14', '14')],
  },
  {
    id: 'monolith', name: 'Monolith', type: 'Skimmer', move: '10" per turn', ram: 'S10, D12 damage, -7 save', crew: 'None', die: 'D8',
    weapons: [{ id: 'gauss-flux-arc', mount: 'All round' }, { id: 'heavy-gauss-cannon', mount: 'Power matrix, BS 5, instead of using the portal' }],
    armour: [loc('1', 'Portal', 'No effect'), loc('2-5', 'Hull', '24'), loc('6-7', 'Power matrix', '22'), loc('8', 'Gauss weapons', '19')],
  },
  {
    id: 'leman-russ', name: 'Leman Russ Battle Tank', type: 'Tracked', slow: '5"', combat: '10"', fast: '20"', ram: 'S8, D12 damage, -5 save', crew: '1 driver, 4 gunners',
    weapons: [{ id: 'battlecannon', mount: 'Turret, 360°, targeter' }, { id: 'lascannon', mount: 'Hull, 90°, targeter' }, { id: 'heavy-bolter', count: 2, mount: 'Sides, 180°, targeter' }],
    armour: [loc('1', 'Track', '16', '16'), loc('2-3', 'Hull', '22', '18'), loc('4', 'Heavy bolter', '17', '17'), loc('5-6', 'Turret', '25', '22')],
  },
  {
    id: 'demolisher', name: 'Leman Russ Demolisher', type: 'Tracked', slow: '4"', combat: '8"', fast: '16"', ram: 'S9, D20 damage, -6 save', crew: '1 driver, 4 gunners',
    weapons: [{ id: 'demolisher-cannon', mount: 'Turret, 360°, targeter' }, { id: 'lascannon', mount: 'Hull, 90°, targeter' }],
    armour: [loc('1', 'Track', '17', '17'), loc('2-3', 'Hull', '22', '20'), loc('4', 'Side sponson', '18', '18'), loc('5-6', 'Turret', '25', '22')],
  },
  {
    id: 'chimera', name: 'Chimera', type: 'Tracked', slow: '6"', combat: '12"', fast: '20"', ram: 'S8, D12 damage, -5 save', crew: '1 driver, 2 gunners', transport: 'One Imperial Guard squad and one character',
    weapons: [{ id: 'multilaser', mount: 'Turret, 360°, targeter' }, { id: 'heavy-bolter', mount: 'Hull, 90°, targeter' }, { id: 'storm-bolter', mount: '360°, targeter; turret gunner or passenger' }, { id: 'lasgun', count: 3, mount: 'Firing ports, 180°, targeter; passengers' }],
    armour: [loc('1-2', 'Track', '16', '16'), loc('3-5', 'Hull', '21', '18'), loc('6', 'Turret', '20', '20')],
  },
  {
    id: 'hellhound', name: 'Hellhound', type: 'Tracked', slow: '5"', combat: '10"', fast: '15"', ram: 'S7, D12 damage, -4 save', crew: '1 driver, 2 gunners',
    weapons: [{ id: 'inferno-cannon', mount: 'Turret, 360°' }, { id: 'heavy-bolter', mount: 'Hull, 90°, targeter' }],
    armour: [loc('1-2', 'Track', '16', '16'), loc('3-4', 'Hull', '21', '18'), loc('5-6', 'Turret', '22', '22')],
  },
  {
    id: 'basilisk', name: 'Basilisk', type: 'Tracked', slow: '5"', combat: '10"', fast: '15"', ram: 'S7, D12 damage, -4 save', crew: '1 driver, 3 gunners',
    weapons: [{ id: 'earthshaker', mount: '45°, targeter' }, { id: 'heavy-bolter', mount: 'Hull, 90°, targeter' }],
    armour: [loc('1-2', 'Track', '16', '16'), loc('3-5', 'Hull', '18', '16'), loc('6', 'Earthshaker', '17', '17')],
  },
  {
    id: 'griffon', name: 'Griffon', type: 'Tracked', slow: '6"', combat: '12"', fast: '20"', ram: 'S8, D12 damage, -5 save', crew: '1 driver, 3 gunners',
    weapons: [{ id: 'heavy-mortar', mount: '90°' }, { id: 'heavy-bolter', mount: 'Hull, 90°, targeter' }],
    armour: [loc('1-2', 'Track', '16', '16'), loc('3-5', 'Hull', '21', '18'), loc('6', 'Mortar (1-3) or crew (4-6)', '17 / –', '17 / –')],
  },
  {
    id: 'sentinel', name: 'Sentinel', type: 'Walker', ram: 'S6, D6 damage, -3 save', crew: '1 Guardsman',
    weapons: [{ id: 'assault-cannon', mount: '90°, targeter' }],
    armour: [loc('1-2', 'Legs', '15', '15'), loc('3', 'Assault cannon', '15', '15'), loc('4-5', 'Body', '15', '15'), loc('6', 'Guardsman', '–', '–')],
  },
]

export const datafaxById = (id: string) => datafaxes.find(d => d.id === id)
