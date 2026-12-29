import { useEffect, useRef, useSyncExternalStore } from 'react'

const subscribe = (l: () => void) => { window.addEventListener('hashchange', l); return () => window.removeEventListener('hashchange', l) }
const read = () => location.hash.replace(/^#\/?/, '')

/** The current address as parts: "#/army/x1/unit/y2" -> ["army", "x1", "unit", "y2"] */
export const useRoute = () => useSyncExternalStore(subscribe, read).split('/').map(p => { try { return decodeURIComponent(p) } catch { return p } })
export const go = (path: string) => { location.hash = `/${path}` }
/** Move on without leaving this screen in the back history. */
export const swap = (path: string) => location.replace(`#/${path}`)

// Whether the screen open now was reached from its army's list, so that going back returns there and not out of the app.
let fromList = false
const isList = (h: string) => /^#\/army\/[^/]+$/.test(h)
const isInside = (h: string) => /^#\/army\/[^/]+\/(unit|add)\//.test(h)
window.addEventListener('hashchange', e => {
  const from = new URL(e.oldURL).hash
  if (!isInside(location.hash)) fromList = false
  else if (!isInside(from)) fromList = isList(from) && location.hash.startsWith(`${from}/`)
})
/** Close a unit or Add screen. Uses the history entry already there, so the phone's back button doesn't reopen it afterwards. */
export const up = (path: string) => { if (fromList) history.back(); else swap(path) }

/** Lets the phone's back button close a pop-up. Returns the function to call from close buttons. */
export function useBackToClose(onClose: () => void) {
  const cb = useRef(onClose)
  useEffect(() => { cb.current = onClose })
  useEffect(() => {
    history.pushState({ sheet: true }, '')
    const onPop = () => cb.current()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  return () => history.back()
}
