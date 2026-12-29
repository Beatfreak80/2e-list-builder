import type { Army, Entry } from '../engine/types.ts'
import { factionById } from '../data/factions/index.ts'
import { findUnit, newId } from '../engine/engine.ts'

// Armies arrive from files and links made by other people, so check their shape before trusting them.

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

function readEntry(v: unknown, depth = 0): Entry | null {
  if (!isObj(v) || typeof v.unit !== 'string' || depth > 4) return null
  const sel: Entry['sel'] = {}
  for (const [k, s] of Object.entries(isObj(v.sel) ? v.sel : {})) {
    if (typeof s === 'string' || typeof s === 'boolean') sel[k] = s
    else if (typeof s === 'number') { if (Number.isFinite(s) && s >= 0) sel[k] = Math.floor(s) }
    else if (Array.isArray(s)) {
      if (s.every(x => typeof x === 'string')) sel[k] = s
      else if (s.every(x => Array.isArray(x) && x.every(y => typeof y === 'string'))) sel[k] = s as string[][]
      else sel[k] = s.map(x => readEntry(x, depth + 1)).filter(x => x !== null)
    } else if (isObj(s)) {
      sel[k] = Object.fromEntries(Object.entries(s).filter((x): x is [string, number] => typeof x[1] === 'number' && x[1] > 0 && Number.isFinite(x[1])))
    }
  }
  return {
    id: typeof v.id === 'string' ? v.id : newId(), unit: v.unit, sel,
    ...(typeof v.name === 'string' ? { name: v.name.slice(0, 80) } : {}),
  }
}

/** Units that used to be bought inside another one, but are now chosen on their own, move out to the army list. */
function lift(faction: string, e: Entry): Entry[] {
  const u = findUnit(factionById(faction)!, e.unit)
  if (!u) return [e]
  const out: Entry[] = []
  const sel = Object.fromEntries(Object.entries(e.sel).filter(([id, v]) => {
    const inside = Array.isArray(v) && v.length > 0 && v.every(x => typeof x === 'object' && !Array.isArray(x))
    if (!inside || u.options.some(o => o.id === id)) return true
    out.push(...(v as Entry[]))
    return false
  }))
  return [{ ...e, sel }, ...out]
}

export function readArmy(v: unknown): Army | null {
  if (!isObj(v) || typeof v.faction !== 'string' || !factionById(v.faction) || !Array.isArray(v.entries)) return null
  const faction = v.faction
  const now = Date.now()
  const limit = Number(v.limit)
  return {
    id: typeof v.id === 'string' ? v.id : newId(),
    name: typeof v.name === 'string' && v.name.trim() ? v.name.slice(0, 80) : 'Unnamed army',
    faction: v.faction,
    limit: Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 2000,
    notes: typeof v.notes === 'string' ? v.notes.slice(0, 5000) : undefined,
    cardRule: v.cardRule === 'rarity' ? 'rarity' : 'once',
    extras: v.extras === true,
    entries: v.entries.map(e => readEntry(e)).filter(e => e !== null).flatMap(e => lift(faction, e)),
    created: typeof v.created === 'number' ? v.created : now,
    updated: typeof v.updated === 'number' ? v.updated : now,
  }
}

/** Accepts a single exported army or a full backup. */
export function readFile(text: string): Army[] {
  let data: unknown
  try { data = JSON.parse(text) } catch { return [] }
  const list = isObj(data) && Array.isArray(data.armies) ? data.armies : [data]
  return list.map(readArmy).filter(a => a !== null)
}

export const toFile = (armies: Army[]) => JSON.stringify({ app: '2e-list-builder', version: 1, armies }, null, 2)

async function pipe(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer())
}

export async function encodeArmy(a: Army): Promise<string> {
  const { created: _c, updated: _u, id: _i, ...rest } = a
  const packed = await pipe(new TextEncoder().encode(JSON.stringify(rest)), new CompressionStream('deflate-raw'))
  let s = ''
  for (const b of packed) s += String.fromCharCode(b)
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

export async function decodeArmy(code: string): Promise<Army | null> {
  try {
    const raw = atob(code.replaceAll('-', '+').replaceAll('_', '/'))
    const json = new TextDecoder().decode(await pipe(Uint8Array.from(raw, c => c.charCodeAt(0)), new DecompressionStream('deflate-raw')))
    const army = readArmy(JSON.parse(json))
    return army && { ...army, id: newId() }
  } catch { return null }
}
