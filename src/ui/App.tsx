import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { factionById } from '../data/factions/index.ts'
import { setLastArmy, useArmies, useSaveFailed } from '../state/store.ts'
import { AddPage } from './AddPage.tsx'
import { ArmiesPage, ImportPage } from './ArmiesPage.tsx'
import { Banner } from './Banner.tsx'
import { ArmyPage } from './ArmyPage.tsx'
import { Toaster } from './parts.tsx'
import { RosterPage } from './RosterPage.tsx'
import { UnitPage } from './UnitPage.tsx'
import { WargearPage } from './WargearPage.tsx'
import { useRoute } from './nav.ts'

// Where the army list was scrolled to, and which unit was opened from it, so closing the unit puts you back there.
let listScroll = 0
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

export function App() {
  const [page = '', id = '', sub = '', subId = ''] = useRoute()
  const armies = useArmies()
  const saveFailed = useSaveFailed()
  const onArmy = page === 'army' ? id : ''

  useEffect(() => { if (onArmy) setLastArmy(onArmy) }, [onArmy])
  const inside = page === 'army' && (sub === 'unit' || sub === 'add')
  const isList = page === 'army' && !!id && !sub
  const before = useRef({ id: '', subId: '', inside: false })
  const [recent, setRecent] = useState('')
  useLayoutEffect(() => {
    const was = before.current
    before.current = { id, subId, inside }
    const back = isList && was.inside && was.id === id
    setRecent(back ? was.subId : '')
    window.scrollTo(0, back ? listScroll : 0)
    if (back) document.getElementById(`unit-${was.subId}`)?.scrollIntoView({ block: 'nearest' })
    if (!isList) return
    const onScroll = () => { listScroll = window.scrollY }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [page, id, sub, subId, inside, isList])

  let body
  if (page === 'wargear') body = <WargearPage />
  else if (page === 'import') body = <ImportPage code={id} />
  else if (page === 'army') {
    const army = armies.find(a => a.id === id)
    const faction = army && factionById(army.faction)
    if (!army || !faction) body = <><Banner tab="armies" /><main className="page"><h1 className="title">No such army</h1><p>It may have been deleted, or saved on another device.</p><p><a href="#/">See your armies</a></p></main></>
    else if (sub === 'add') body = <AddPage army={army} faction={faction} band={subId} />
    else if (sub === 'unit') body = <UnitPage key={subId} army={army} faction={faction} entryId={subId} />
    else if (sub === 'roster') body = <RosterPage army={army} faction={faction} />
    else body = <ArmyPage army={army} faction={faction} recent={recent} />
  } else body = <ArmiesPage armies={armies} />

  return (
    <>
      {saveFailed && <p className="save-failed" role="alert">This browser won’t let the app save. Export your army before closing this page.</p>}
      <div key={`${page}/${id}/${sub}`} className={`view ${inside ? 'inside' : recent ? 'returned' : ''}`}>{body}</div>
      <Toaster />
    </>
  )
}
