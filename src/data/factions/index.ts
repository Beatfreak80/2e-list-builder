import type { Faction } from '../../engine/types.ts'
import { imperialGuard } from './imperial-guard.ts'
import { necrons } from './necrons.ts'

/** Add a new army here once its file exists. Everything else in the app reads from this list. */
export const factions: Faction[] = [imperialGuard, necrons]

export const factionById = (id: string) => factions.find(f => f.id === id)
