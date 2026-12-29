import type { ReactNode } from 'react'
import { armyCost } from '../engine/engine.ts'
import type { Army, Faction } from '../engine/types.ts'
import { lastArmy, useArmies } from '../state/store.ts'
import { up } from './nav.ts'

function Total({ army, f }: { army: Army; f: Faction }) {
  const left = army.limit - armyCost(f, army)
  return <div className="top-total"><b>{army.limit - left}</b> / {army.limit}<small className={left < 0 ? 'bad' : ''}>{left < 0 ? `${-left} over` : `${left} left`}</small></div>
}

/** The top of every main screen: the menu, always in the same place, then the open army's points as the first line of the page. */
export function Banner({ tab, army, faction, children }: { tab: 'armies' | 'army' | 'roster' | 'wargear'; army?: Army; faction?: Faction; children?: ReactNode }) {
  const armies = useArmies()
  const id = (army ?? armies.find(a => a.id === lastArmy()) ?? armies[0])?.id
  const link = (key: typeof tab, label: string, href?: string) => href
    ? <a href={href} className={tab === key ? 'on' : ''} aria-current={tab === key ? 'page' : undefined}>{label}</a>
    : <span aria-disabled="true">{label}</span>
  return (
    <header className="topbar">
      <nav className="tabs">
        {link('armies', 'Armies', '#/')}
        {link('army', 'Army list', id && `#/army/${id}`)}
        {link('roster', 'Roster', id && `#/army/${id}/roster`)}
        {link('wargear', 'Wargear', '#/wargear')}
      </nav>
      {army && faction && <div className="top-row status"><Total army={army} f={faction} />{children}</div>}
    </header>
  )
}

/** The top of a screen opened from the army list. It has no menu: the one way out is back to the army. */
export function DrillBanner({ army, faction, kind, title }: { army: Army; faction: Faction; kind: string; title: ReactNode }) {
  const path = `army/${army.id}`
  return (
    <header className="topbar">
      <div className="top-row">
        <a className="back" href={`#/${path}`} aria-label={`Back to ${army.name}`} onClick={e => { e.preventDefault(); up(path) }}><span>{army.name}</span></a>
        <Total army={army} f={faction} />
      </div>
      <div className="drill-head"><small>{kind}</small><h1 className="unit-title">{title}</h1></div>
    </header>
  )
}
