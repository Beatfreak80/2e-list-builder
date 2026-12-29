import { useSyncExternalStore } from 'react'
import type { Army, Entry } from '../engine/types.ts'
import { newId } from '../engine/engine.ts'
import { readArmy } from './share.ts'

// Everything lives in this browser. Every change is written straight away.
const KEY = '2e-list-builder:armies'
const LAST = '2e-list-builder:last-army'

let armies: Army[] = load()
let saveFailed = false
const listeners = new Set<() => void>()

function load(): Army[] {
  const raw = localStorage.getItem(KEY)
  if (!raw) return []
  try {
    const data: unknown = JSON.parse(raw)
    if (Array.isArray(data)) return data.map(readArmy).filter(a => a !== null)
  } catch { /* fall through: keep a copy of what we could not read */ }
  localStorage.setItem(`${KEY}:unreadable`, raw)
  return []
}

function commit(next: Army[]) {
  armies = next
  try { localStorage.setItem(KEY, JSON.stringify(armies)); saveFailed = false } catch { saveFailed = true }
  listeners.forEach(l => l())
}

// Another tab saved: pick up its version.
window.addEventListener('storage', e => { if (e.key === KEY) { armies = load(); listeners.forEach(l => l()) } })

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const useArmies = () => useSyncExternalStore(subscribe, () => armies)
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => saveFailed)

export const getArmies = () => armies
export function createArmy(a: Omit<Army, 'id' | 'created' | 'updated'>): Army {
  const now = Date.now()
  const army = { ...a, id: newId(), created: now, updated: now }
  commit([army, ...armies])
  // Ask the browser not to clear our storage when space runs low.
  void navigator.storage?.persist?.()
  return army
}
export function updateArmy(id: string, fn: (a: Army) => Army) {
  commit(armies.map(a => (a.id === id ? { ...fn(a), updated: Date.now() } : a)))
}
export const updateEntry = (armyId: string, entry: Entry) => updateArmy(armyId, a => ({ ...a, entries: a.entries.map(e => (e.id === entry.id ? entry : e)) }))
export const deleteArmy = (id: string) => commit(armies.filter(a => a.id !== id))
export const restoreArmy = (a: Army) => commit([a, ...armies.filter(x => x.id !== a.id)])

/** Adds imported armies. An army that is already here unchanged is skipped; a changed one is added as a copy. */
export function importArmies(incoming: Army[]): number {
  const fresh = incoming.flatMap(a => {
    const same = armies.find(x => x.id === a.id)
    if (!same) return [a]
    return JSON.stringify(same.entries) === JSON.stringify(a.entries) && same.name === a.name && same.limit === a.limit ? [] : [{ ...a, id: newId(), name: `${a.name} (imported)` }]
  })
  if (fresh.length) commit([...fresh, ...armies])
  return fresh.length
}

export const lastArmy = () => localStorage.getItem(LAST) ?? ''
export const setLastArmy = (id: string) => { try { localStorage.setItem(LAST, id) } catch { /* not essential */ } }
