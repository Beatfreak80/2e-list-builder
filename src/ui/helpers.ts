import { armour, weaponById, weaponName } from '../data/weapons.ts'

export const pts = (n: number) => `${n} point${n === 1 ? '' : 's'}`

/** One-line weapon summary for pickers. */
export function weaponLine(id: string): string {
  const w = weaponById(id)
  if (!w) return ''
  return w.profiles.map(p => [p.name && `${p.name}:`, p.range, p.S !== '–' && (p.S === 'User' ? 'user’s strength' : `S${p.S}`), p.D !== '1' && `${p.D} damage`, p.save !== '–' && `${p.save} save`].filter(Boolean).join(', ').replace(':,', ':')).join(' · ')
}

const saveText = (s: string) => s.replace(/^(\S+)(?: \((\S+) vs blast\))?$/, (_, all, blast) => `${all} save${blast ? `, ${blast} against blast` : ''}`)
export const armourText = (id?: string) => (id && armour[id] ? (id === 'none' ? 'None' : [armour[id].name, saveText(armour[id].save)].filter(Boolean).join(' (') + (armour[id].name && ')')) : '')

/** "Laspistol, sword, frag grenades": only the first starts with a capital, unless it is a proper name. */
export const weaponList = (ids: string[]) =>
  ids.map(weaponName).map((n, i) => (i && !/[A-Z]/.test(n.slice(1)) ? n[0].toLowerCase() + n.slice(1) : n)).join(', ')

/** "1 Sergeant", "9 Guardsmen", "Weapons team (2 models)". Teams are always pairs. */
export function modelsText(count: number, name: string): string {
  if (/team$/i.test(name)) return count > 2 ? `${count / 2} ${name}s (2 models each)` : `${name} (2 models)`
  return `${count} ${count === 1 ? name : /man$/.test(name) ? name.replace(/man$/, 'men') : `${name}s`}`
}

export type Toast = { text: string; undo?: () => void }
let show: ((t: Toast) => void) | null = null
export const toast = (text: string, undo?: () => void) => show?.({ text, undo })
export const onToast = (fn: (t: Toast) => void) => { show = fn; return () => { show = null } }

export function download(name: string, text: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
