import type { Card } from '../engine/types.ts'

const GUARD = ['imperial-guard'], NECRONS = ['necrons']
const DM = 'Dark Millennium', BOX = '2nd Edition box'
type Extra = Partial<Omit<Card, 'id' | 'name' | 'points' | 'deck' | 'rarity' | 'source' | 'text'>>
const g = (id: string, name: string, points: number, rarity: Card['rarity'], source: string, text: string, x: Extra = {}): Card => ({ id, name, points, deck: 'wargear', rarity, source, text, ...x })
const v = (id: string, name: string, points: number, source: string, text: string, x: Extra = {}): Card => ({ id, name, points, deck: 'vehicle', source, text, armies: GUARD, ...x })

const nec = (id: string, name: string, points: number, rarity: Card['rarity'], page: number, text: string, x: Extra = {}) => g(id, name, points, rarity, `Codex: Necrons p${page}`, text, { armies: NECRONS, ...x })
const LORD = { units: ['necron-lord'], name: 'Necron Lord' }, GUARDIAN = { units: ['necron-guardian'], name: 'Necron Guardian' }

/** Cards with no `armies` are open to any army. */
export const cards: Card[] = [
  g('aegis-suit', 'Aegis Suit', 18, 'Rare', DM, 'Save on a 4+ against any hostile psychic power aimed at the wearer. Works alongside armour and force fields.'),
  g('ammo-feed', 'Ammo Feed', 5, 'Uncommon', 'Citadel Journal 2', 'Fits a storm bolter or plasma gun. Re-roll one Sustained Fire dice.', { armies: GUARD, needsWeapon: ['storm-bolter', 'plasma-gun', 'combi-weapon'] }),
  g('ap-ammo', 'Armour Piercing Ammo', 5, 'Uncommon', DM, 'Declare before one shot. Save modifier becomes -6, and add a dice to armour penetration by weapon Strength: S1-3 D3, S4-5 D6, S6-7 D12, S8+ D20.', { oneUse: true }),
  g('aux-gl', 'Auxiliary Grenade Launcher', 8, 'Uncommon', DM, 'Fits a basic weapon and holds one type of grenade, chosen before the game. Fire the launcher or the weapon each turn, not both.', { weapon: 'aux-grenade-launcher' }),
  g('bionic-arm', 'Bionic Arm', 5, 'Uncommon', DM, '+1 Strength in hand-to-hand combat and when throwing grenades. +1 Initiative in hand-to-hand combat.'),
  g('bionic-eye', 'Bionic Eye', 5, 'Uncommon', BOX, '+1 to hit with all shooting. Detects hidden troops and energy sources within 24". Does not combine with a Targeter.', { notWith: ['targeter'] }),
  g('bionic-leg', 'Bionic Leg', 3, 'Uncommon', DM, '+1 Attack. Each round of combat won allows one kick: +2 Strength, D3 damage, and knocks back a target of the same size or smaller D3".'),
  g('cameleoline', 'Cameleoline', 5, 'Uncommon', DM, 'Extra -1 to hit the wearer while stationary, on top of cover. While hiding, enemies can detect but never spot the wearer.'),
  g('combat-drugs', 'Combat Drugs', 25, 'Rare', DM, 'Use at any time: doubles Movement, Initiative and Attacks, +1 Strength and Toughness. At the end of each of your turns a 5+ costs 1 wound, no armour save. Ends when the character is wounded.', { oneUse: true, notWith: ['frenzon'] }),
  g('combi-weapon', 'Combi-Weapon', 10, 'Uncommon', BOX, 'A boltgun joined to a flamer, meltagun, plasma gun or second boltgun (which counts as a storm bolter). Fix the pairing before the game.', { armies: GUARD, weapon: 'combi-weapon' }),
  g('conversion-field', 'Conversion Field', 10, 'Rare', BOX, 'Unmodified 4+ save before armour. Each save made gives off a flash with a radius equal to the attack’s Strength; unprotected models inside are blinded on a 4+.', { field: true }),
  g('digital-lasers', 'Digital Lasers', 6, 'Rare', DM, 'As hand-to-hand combat begins, fire three automatic shots at opponents in base contact. Leaves both hands free.', { weapon: 'digital-lasers' }),
  g('displacer-field', 'Displacer Field', 20, 'Rare', BOX, 'Unmodified 3+ save. On a save the wearer jumps D6" in a random direction and the attack misses, unless a template or blast still covers them. No use against a Vortex Grenade.', { field: true }),
  g('force-axe', 'Force Axe', 10, 'Rare', DM, 'Adds Mastery Level to Strength. Holds 1 unused Force card, which can be spent in combat for +3 Strength and a -3 save. Daemons are wounded automatically with no save.', { psykerOnly: true, weapon: 'force-axe' }),
  g('force-rod', 'Force Rod', 15, 'Rare', DM, 'Adds Mastery Level to Strength. Holds up to 3 unused Force cards for later psychic phases. Daemons are wounded automatically with no save.', { psykerOnly: true, weapon: 'force-rod' }),
  g('force-sword', 'Force Sword', 10, 'Rare', DM, 'Adds Mastery Level to Strength, and can parry. Holds 1 unused Force card, which can be spent in combat for +2 Strength and a -2 save. Daemons are wounded automatically with no save.', { psykerOnly: true, weapon: 'force-sword' }),
  g('frenzon', 'Frenzon', 5, 'Uncommon', DM, 'Causes Frenzy or Hatred with no Leadership test. One dose of antidote ends it. Each dose after the first costs D3 wounds on a roll of 1.', { notWith: ['combat-drugs'] }),
  g('haywire-grenade', 'Haywire Grenade', 10, 'Uncommon', BOX, '1½" blast. Penetrates vehicles automatically, with -1 on the damage roll. Troops are unharmed, but vehicle crew and Terminators take a Strength 3 hit with no save.', { oneUse: true }),
  g('immune', 'Immune', 5, 'Uncommon', DM, 'Ignore choke, hallucinogen, rad, scare, toxin and virus grenades.'),
  g('jump-pack', 'Jump Pack', 10, 'Uncommon', DM, 'Instead of moving, leap up to 18" in a straight line (12" through woods or over single-storey buildings), then roll scatter: D3" on an arrow. May shoot after landing, but not with a move-or-fire weapon.'),
  g('mc-bolt-pistol', 'Master-crafted Bolt Pistol', 10, 'Rare', 'Codex: Space Wolves', 'A finely made bolt pistol with longer range and better accuracy.', { armies: GUARD, weapon: 'mc-bolt-pistol' }),
  g('mc-plasma-pistol', 'Master-crafted Plasma Pistol', 15, 'Rare', 'Codex: Angels of Death', 'A plasma pistol that fires every turn without recharging.', { armies: GUARD, weapon: 'mc-plasma-pistol' }),
  g('medi-pack', 'Medi-Pack', 10, 'Uncommon', DM, 'Spend a turn in base contact with a patient. At the end of the combat phase, do one: restore 1 wound to a living character, save a model on 0 wounds on a 5+, cure blindness, cure gas, or end a psychology effect.'),
  g('power-field', 'Power Field', 35, 'Rare', DM, 'Unmodified 2+ save against shooting only. The bearer counts as encumbered in hand-to-hand combat.', { field: true }),
  g('psycannon', 'Psycannon', 30, 'Rare', DM, 'Automatically wounds psykers and daemons, who also lose a random psychic power. Daemons get no save.', { armies: GUARD, weapon: 'psycannon' }),
  g('psychic-hood', 'Psychic Hood', 25, 'Rare', DM, 'Re-roll the dice when trying to nullify a psychic power.', { psykerOnly: true }),
  g('purity-seal', 'Purity Seal', 8, 'Uncommon', 'Codex: Sisters of Battle', 'Ignore fear and terror. Shrug off a psychic attack on a 4+; once it has worked, it is used up.', { armies: GUARD, oneUse: true }),
  g('rad-grenades', 'Rad Grenades', 25, 'Rare', DM, 'Place a hidden Rad counter where it lands. Models inside its secret radius are hit at once, and again every turn they stay. The counter lasts all game.', { weapon: 'rad-grenade' }),
  g('refractor-field', 'Refractor Field', 5, 'Uncommon', BOX, 'Unmodified 5+ save before armour. The glow means the bearer cannot hide.', { field: true }),
  g('scanner', 'Scanner', 1, 'Uncommon', BOX, 'Automatically detects hidden troops within 24".'),
  g('seeking-ammo', 'Seeking Ammo', 5, 'Uncommon', DM, 'For projectile weapons. One shot hits on a 2+ whatever the modifiers, even at a detected target out of sight. Not with other special ammunition.', { oneUse: true }),
  g('stasis-grenade', 'Stasis Grenade', 20, 'Rare', DM, '2" blast. Everything under it is frozen: it cannot act or be affected. Models within 4" move at half rate and need a 4+ to shoot. Each turn, the loop ends on a 1-2.', { oneUse: true }),
  g('storm-shield', 'Storm Shield', 10, 'Rare', DM, 'Unmodified 4+ save before armour, front 90° only. Takes one hand, and can parry.', { armies: GUARD, field: true }),
  g('targeter', 'Targeter', 2, 'Uncommon', DM, 'Fitted to one weapon, which gains +1 to hit. Cannot be swapped between weapons during the game.', { notWith: ['bionic-eye'] }),
  g('teleport-jammer', 'Teleport Jammer', 20, 'Rare', DM, 'Force a second scatter roll on anything teleporting within 36". A double 1 or 2 on either roll destroys it. Psykers’ own powers are unaffected.'),
  g('toxin-grenade', 'Toxin Grenade', 15, 'Rare', DM, '1½" blast, and the cloud stays. Kills most troops on a 2+, or Guard, Guardians, Squats and ’eavy armour on a 3+. No effect on sealed armour, vehicles or Tyranids.', { oneUse: true }),
  g('virus-grenade', 'Virus Grenade', 50, 'Rare', DM, '2" blast. Kills unsealed troops on a 3+, then spreads: each victim infects models within D6" on a 4+. Often banned at events.', { oneUse: true }),
  g('vortex-grenade', 'Vortex Grenade', 50, 'Rare', BOX, '1½" blast that destroys everything under it with no saves or fields. Each turn roll a D6: 1-2 it closes, 3-4 it stays, 5+ it drifts D6".', { oneUse: true }),
  g('warp-jump', 'Warp Jump', 30, 'Rare', DM, 'Instead of moving, teleport anywhere on the table: lands on a hit, otherwise scatters 2D10" (a double 1 loses the bearer for good). May shoot and fight that turn.'),

  // Named characters' own cards: they must carry them. They pay for them on top of their listed cost. Prices are on the Codex card sheet.
  g('bale-eye', 'Bale Eye', 5, 'Unique', 'Codex p85', 'At the start of each hand-to-hand phase, automatically hits one model already fighting Yarrick.', { armies: GUARD, bearer: 'Yarrick', weapon: 'bale-eye' }),
  g('battle-claw', 'Battle Claw', 10, 'Unique', 'Codex p85', 'An Ork claw fitted with a power field; as good as a power fist.', { armies: GUARD, bearer: 'Yarrick', weapon: 'battle-claw' }),
  g('force-field', 'Force Field', 20, 'Unique', 'Codex p85', 'Whenever Yarrick is hit, roll a D6 and take it off the Strength of the attack. At 0 or less the attack is stopped.', { armies: GUARD, bearer: 'Yarrick', field: true }),
  g('claw-desert-tigers', 'Claw of the Desert Tigers', 16, 'Unique', 'Codex p87', 'A power sword of legend. Al’rahem causes fear.', { armies: GUARD, bearer: 'Al’rahem' }),
  g('eye-falcon', 'Eye of the Falcon', 2, 'Unique', 'Codex p90', '+1 to hit with any weapon Mogul Kamir fires.', { armies: GUARD, bearer: 'Mogul Kamir' }),
  g('crushing-arm', 'Crushing Arm of Kamir', 20, 'Unique', 'Codex p90', 'After working out hits in combat, roll a D6. If it is no higher than the number of hits, double them. A 6 always fails.', { armies: GUARD, bearer: 'Mogul Kamir' }),

  // Codex: Necrons (pp14-19)
  nec('phase-shifter', 'Phase Shifter', 10, 'Uncommon', 15, 'Unmodified 4+ saving throw. Counts as an energy field.', { field: true }),
  nec('warp-null-zone', 'Warp Null Zone', 35, 'Uncommon', 17, 'Any psychic power cast within 6" is nullified on a 4+, as is any power whose effects reach within 6".'),
  nec('inertial-dampener', 'Inertial Dampener', 40, 'Uncommon', 17, 'Enemies firing into or through the area within 3" are at -1 to hit. More than one is not cumulative.'),
  nec('sensorium', 'Sensorium', 5, 'Uncommon', 17, 'Includes a Scanner, and gives +1 to hit with any ranged weapon.'),
  nec('phase-sword', 'C’tan Phase Sword', 18, 'Uncommon', 17, 'No armour or energy field saves; only a dodge or Displacer Field can stop it. May parry.', { onlyFor: LORD, weapon: 'ctan-phase-sword' }),
  nec('chronometron', 'Chronometron', 15, 'Rare', 15, 'The model and any unit with him may run and still shoot, or charge at triple movement.', { oneUse: true }),
  nec('lightning-field', 'Lightning Field', 25, 'Rare', 15, 'For each wound the model or his unit suffers in hand-to-hand combat, the enemy who struck takes an automatic Strength 4 hit. Work these out after each fight.'),
  nec('nightmare-shroud', 'Nightmare Shroud', 30, 'Rare', 15, 'In the shooting phase, instead of firing: every enemy unit with a model within 12" takes a Break test at once, on top of any others that turn.'),
  nec('phylactery', 'Phylactery', 35, 'Rare', 16, 'Replaces the “We’ll be back” roll, with no modifiers. 1-2: removed. 3: stays down, roll again next Necron turn. 4: stands with 1 wound. 5: with 2 wounds. 6: with all 3.', { onlyFor: LORD }),
  nec('solar-pulse', 'Solar Pulse', 25, 'Rare', 16, 'Use at the start of your turn, after “We’ll be back” rolls. Until the end of the enemy’s next turn, anyone shooting at the model or his unit must first roll a 4+, or may pick another target.', { oneUse: true }),
  nec('resurrection-orb', 'Resurrection Orb', 75, 'Rare', 16, 'Necrons within 6", the Lord included, may re-roll “We’ll be back” rolls at the start of the turn. The second result stands.', { onlyFor: LORD }),
  nec('veil-of-darkness', 'Veil of Darkness', 75, 'Rare', 16, 'At the start of the movement phase, instead of moving, the model and any unit with him go anywhere on the table over 2" from the enemy, even out of combat and with no penalty. They count as moving, but not running, for shooting.', { oneUse: true }),
  nec('gauntlet-of-fire', 'Gauntlet of Fire', 15, 'Rare', 18, 'Re-roll failed rolls to wound in hand-to-hand combat. Also fires as a flamer.', { onlyFor: LORD, weapon: 'gauntlet-flamer' }),
  nec('mantle-stormlord', 'Mantle of the Stormlord', 45, 'Unique', 18, 'Strategy rating 5, and Ponderous reaches 16" instead of 8". Once each shooting phase, on top of the Lord’s own shooting, pick any enemy unit, seen or not: on a 5-6 it takes D3 lightning hits, on a random location for a vehicle.', { onlyFor: LORD, weapon: 'mantle-lightning' }),
  nec('diviners-orrery', 'Diviner’s Orrery', 15, 'Unique', 18, 'Once per battle, have any one dice roll by either player rolled again. The second result stands.', { onlyFor: GUARDIAN, oneUse: true }),
  nec('staff-infinite', 'Staff of the Infinite', 40, 'Unique', 18, 'On a 2-3 for “We’ll be back”, remove a friendly Warrior, Immortal, Pariah, Deathmark or Flayed One and put the bearer in its place with 1 wound and all his wargear. With none on the table he is removed, as he is on a 1.', { onlyFor: GUARDIAN }),
  nec('crown-nemesor', 'Crown of the Nemesor', 20, 'Unique', 19, 'At the start of each Necron turn pick one unit the bearer can see: a Necron unit may run this turn despite Ponderous, or an enemy unit may not run in its next turn.', { onlyFor: GUARDIAN }),
  nec('ghostwalk-mantle', 'Ghostwalk Mantle', 30, 'Unique', 19, 'At the start of any hand-to-hand combat phase, if a Necron Lord or another Guardian is fighting, the bearer may teleport into contact with that opponent. Counts as charging, and leaves his own combat without being hit.', { onlyFor: GUARDIAN }),
  nec('travellers-scythe', 'Traveller’s Scythe', 40, 'Unique', 19, 'Goes on the bearer’s Warscythe. Instead of shooting, pick an enemy vehicle or Dreadnought within 18": on a 4+ fire one of its weapons at any target with its crew’s BS. It counts as stationary.', { onlyFor: GUARDIAN, needsWeapon: ['warscythe'] }),

  // Vehicle cards
  v('ablative-armour', 'Ablative Armour', 15, 'White Dwarf 178', 'Ignore the first hit that penetrates. No help against graviton or shokk attack guns, or for exposed crew.'),
  v('bulldozer-blade', 'Bulldozer Blade', 15, DM, '+1 ram Strength and +D6 ram damage. Frontal hull hits are caught on a 4+, adding D6 armour against that shot. Lost once the hull is penetrated from the front.', { notTags: ['walker', 'skimmer', 'bike'] }),
  v('ceramite-armour', 'Ceramite Armour', 50, 'White Dwarf 178', 'Halve armour penetration rolls from multi-meltas, meltaguns and melta bombs.'),
  v('composite-armour', 'Composite Armour', 30, 'Citadel Journal 6', 'Shots from the side must penetrate the front armour value.', { notTags: ['skimmer', 'exposed'] }),
  v('ejector-seats', 'Ejector Seats', 5, 'Citadel Journal 6', 'When the skimmer is destroyed, each crew member escapes on a roll under Initiative.', { needsTags: ['skimmer'] }),
  v('electro-hull', 'Electro-Hull', 10, 'White Dwarf 178', 'Models must pass their basic armour save before attacking the vehicle hand-to-hand, or be thrown back 1" and lose the attack.', { notTags: ['exposed'] }),
  v('fire-control', 'Fire Control System', 25, 'Citadel Journal 6', 'Replaces the targeter on one weapon, which may fire at any point in the movement phase.'),
  v('vc-heavy-flamer', 'Heavy Flamer', 10, DM, 'Swap a heavy bolter for a heavy flamer. Paid for each weapon swapped.', { perWeapon: true, needsWeapon: ['heavy-bolter'], weapon: 'heavy-flamer' }),
  v('hunter-killer', 'Hunter-Killer Missile', 30, DM, 'One missile, hitting vehicles, Dreadnoughts and buildings on a 3+ at any range with no modifiers. Needs no crew.', { notTags: ['skimmer', 'bike'], oneUse: true, weapon: 'hunter-killer' }),
  v('null-shield', 'Null-Shield', 35, DM, 'Psychic powers aimed at the vehicle only work on a scatter dice hit; otherwise they are deflected 2D6". Area powers are nullified on a 4+.'),
  v('reinforced-armour', 'Reinforced Armour', 10, DM, '+1 armour everywhere except wheels and tracks. Speeds drop by 1" slow, 2" combat and 4" fast; walkers lose 2".'),
  v('searchlight', 'Searchlight', 5, DM, 'Place a 2" marker in line of sight. Hidden enemies under it are spotted in soft cover and detected in hard cover.'),
  v('vc-storm-bolters', 'Storm Bolters', 5, DM, 'Adds a storm bolter that any crew member or passenger can fire. Re-roll a jam. Paid for each weapon.', { perWeapon: true, weapon: 'storm-bolter' }),
  v('supercharged-engine', 'Supercharged Engine', 5, DM, 'Add D6" to combat speed or 2D6" to fast speed. A maximum roll must be used in full.', { notTags: ['walker'] }),
  v('vortex-detonator', 'Vortex Detonator', 50, 'White Dwarf 178', 'Vortex grenades thrown from within 12" go off on the thrower.'),
]
