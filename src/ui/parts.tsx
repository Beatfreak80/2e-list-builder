import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ruleById } from '../data/rules.ts'
import { traits, weaponById } from '../data/weapons.ts'
import { entryName, listingName } from '../engine/engine.ts'
import type { Card, Entry, Faction, Profile, WeaponProfile } from '../engine/types.ts'
import { onToast, type Toast } from './helpers.ts'
import { useBackToClose } from './nav.ts'

/** "NAME ............ 100 points", the way the codex heads every entry. */
export function Leader({ left, right, className = '' }: { left: ReactNode; right: ReactNode; className?: string }) {
  return <span className={`leader ${className}`}><span className="l">{left}</span><i aria-hidden="true" /><span className="r">{right}</span></span>
}

/** A unit's own name, followed by what it is in grey if the player renamed it. */
export function UnitName({ f, e }: { f: Faction; e: Entry }) {
  const listing = listingName(f, e)
  return <>{entryName(f, e)}{listing && <> <span className="listing">{listing}</span></>}</>
}

/** A titled box around things that belong together. `flat` is for reading matter rather than rows. */
export function Group({ title, note, flat, className = '', children }: { title: ReactNode; note?: ReactNode; flat?: boolean; className?: string; children: ReactNode }) {
  return (
    <section className={`group ${flat ? 'flat' : ''} ${className}`}>
      <h2 className="bar"><span>{title}</span>{note && <span className="bar-note">{note}</span>}</h2>
      <div className="group-b">{children}</div>
    </section>
  )
}

const KEYS = ['M', 'WS', 'BS', 'S', 'T', 'W', 'I', 'A', 'Ld'] as const
export function StatTable({ profiles }: { profiles: Profile[] }) {
  if (!profiles.length) return null
  return (
    <table className="stats">
      <thead><tr><th>Troop type</th>{KEYS.map(k => <th key={k}>{k}</th>)}</tr></thead>
      <tbody>{profiles.map(p => <tr key={p.name}><th scope="row">{p.name}</th>{KEYS.map(k => <td key={k}>{p.stats[k]}</td>)}</tr>)}</tbody>
    </table>
  )
}

export function WeaponTable({ ids }: { ids: string[] }) {
  const list = ids.map(weaponById).filter(w => !!w)
  if (!list.length) return null
  const cells = (p: WeaponProfile) => <><td>{p.range ?? 'Combat'}</td><td>{p.hit ?? '–'}</td><td>{p.S}</td><td>{p.D}</td><td>{p.save}</td><td>{p.ap}</td></>
  return (
    <div className="table-scroll">
      <table className="stats weapons">
        <thead><tr><th>Weapon</th><th>Range</th><th>To hit</th><th>Str</th><th>Dam</th><th>Save</th><th>Armour pen.</th></tr></thead>
        {list.map(w => (
          <tbody key={w.id}>
            {w.profiles.length === 1 && !w.profiles[0].name
              ? <tr><th scope="row">{w.name}</th>{cells(w.profiles[0])}</tr>
              : <><tr><th scope="rowgroup" colSpan={7}>{w.name}</th></tr>{w.profiles.map(p => <tr key={p.name}><th scope="row" className="sub">{p.name}</th>{cells(p)}</tr>)}</>}
            {(w.traits.length > 0 || w.note) && <tr className="traits"><td colSpan={7}>{[w.traits.join(', '), w.note].filter(Boolean).join('. ')}</td></tr>}
          </tbody>
        ))}
      </table>
    </div>
  )
}

export function RuleList({ ids }: { ids: string[] }) {
  return <>{ids.map(ruleById).filter(r => !!r).map(r => <p key={r.id} className="rule"><b>{r.name}.</b> {r.text}</p>)}</>
}
export function TraitList({ names }: { names: string[] }) {
  return <>{names.filter(n => traits[n]).map(n => <p key={n} className="rule"><b>{n}.</b> {traits[n]}</p>)}</>
}

export function CardBody({ card }: { card: Card }) {
  return (
    <>
      <p>{card.text}</p>
      <p className="fine">{[card.rarity, card.psykerOnly && 'Psykers only', (card.bearer ?? card.onlyFor?.name) && `${card.bearer ?? card.onlyFor?.name} only`, card.oneUse && 'One use', card.source].filter(Boolean).join(' · ')}</p>
    </>
  )
}

/** Pop-up panel from the bottom of the screen, styled as the codex's grey Wargear List page. */
export function Sheet({ title, sub, onClose, children }: { title: string; sub?: ReactNode; onClose: () => void; children: (close: () => void) => ReactNode }) {
  const close = useBackToClose(onClose)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    d?.showModal()
    document.body.classList.add('locked')
    return () => { d?.close(); document.body.classList.remove('locked') }
  }, [])
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onCancel={e => { e.preventDefault(); close() }} onClick={e => { if (e.target === e.currentTarget) close() }}>
      <div className="sheet-in">
        <header><h2>{title}</h2><button className="solid" onClick={close}>Done</button></header>
        {sub && <div className="sheet-sub">{sub}</div>}
        <div className="sheet-body">{children(close)}</div>
      </div>
    </dialog>
  )
}

/** A line in a list you can tick: "[x] Power sword ........ 6" */
export function PickRow({ on, name, detail, price, radio, disabled, onPick, children }: {
  on: boolean; name: string; detail?: ReactNode; price: ReactNode; radio?: boolean; disabled?: string | null; onPick: () => void; children?: ReactNode
}) {
  return (
    <div className={`pick ${on ? 'on' : ''} ${disabled && !on ? 'off' : ''}`}>
      <button type="button" role={radio ? 'radio' : 'checkbox'} aria-checked={on} disabled={!!disabled && !on} onClick={onPick}>
        <span className={`box ${radio ? 'round' : ''}`} aria-hidden="true" />
        <span className="pick-main">
          <Leader left={name} right={price} />
          {detail && <small>{detail}</small>}
          {disabled && <small className="why">{disabled}</small>}
        </span>
      </button>
      {children}
    </div>
  )
}

export function Stepper({ value, min = 0, max, label, onChange }: { value: number; min?: number; max: number; label: string; onChange: (n: number) => void }) {
  return (
    <span className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label={`Fewer: ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <output>{value}</output>
      <button type="button" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
    </span>
  )
}

// ---- Messages with an Undo ----

export function Toaster() {
  const [t, setT] = useState<Toast | null>(null)
  useEffect(() => onToast(setT), [])
  useEffect(() => { if (!t) return; const id = setTimeout(() => setT(null), t.undo ? 7000 : 3000); return () => clearTimeout(id) }, [t])
  return <div className="toast" role="status">{t && <div><span>{t.text}</span>{t.undo && <button onClick={() => { t.undo?.(); setT(null) }}>Undo</button>}</div>}</div>
}

