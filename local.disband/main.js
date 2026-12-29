import { installButtons } from './roster.js'

// The public crew API has no dismissal order. These aliases are specific to Steam 27744807.
// Using the game's own order preserves pilot rules, kit, the crew log and events.
const bundle = 'boot-CV1g4MUk.js'
const changed = 'The roster changed. Close this window and select the troops again.'
const soloOnly = 'Disbanding is available in solo play only.'

export function engineFor({ a36: orderSpec, lM: session, v4: militia }, api) {
  if (typeof orderSpec !== 'function' || typeof session !== 'function' ||
      typeof militia !== 'function' || typeof api?.crew?.list !== 'function' ||
      typeof api.getTable !== 'function') return null
  const service = orderSpec('reserve.returnToService')
  if (typeof service?.fn !== 'function' || typeof service.spec?.predict !== 'function') return null
  return { service, session, militia, crew: api.crew,
    minimum: () => api.getTable('CREW_TUNE')?.minRoster }
}

function inCoop(g, engine) {
  return engine.session()?.active || g.coopCaller || g.visit
}

function inQueue(queue, u) {
  return queue?.some(item => item === u || item?.u === u || item === u.id)
}

function shipBlock(g, u, engine) {
  if (u.downed || g.medbay?.includes(u) || g.wardWait?.has(u)) return 'Recover in the med ward first'
  if (!u.extracted || u.away || u.inbound || u.inCraft || u.boarded || u.mounted ||
      g.units?.includes(u) || inQueue(g.deployQueue, u) || inQueue(g.returnQueue, u) ||
      g._insertWave?.units?.includes(u.id)) return 'Return to the ship first'
  // Test eligibility as a reservist on a scratch roster. The native team
  // lookup normalises team lists, so it must never see real teams on preview.
  const view = { squad: g.squad, medbay: g.medbay, returnQueue: g.returnQueue,
    campaign: { ...g.campaign, teams: { list: [], seq: 0, sel: null } } }
  return engine.service.spec.predict(view, u)
}

function groundBlock(g, u, record) {
  if (!record || record.name !== u.name || record.dead || record.gone || record.subGar ||
      u.postGuard || u.civMilitia) return 'Garrison or special duty'
  if (record.away || u.away || u.gfAway || u.mu || u.inbound || u.extracted) return 'Away from this colony'
  if (u.mounted || u._ride || record.ride) return 'Dismount first'
  if (record.downed || u.downed || u.carriedBy || u.carrying || u.reviving || u._heal) return 'Medical duty'
  if (u.target?.alive || u._resp || u.investigating || u.salvager || u.order?.type === 'colonyBurial')
    return 'On duty'
  if (!g.units?.includes(u) || typeof g.removeCivilian !== 'function') return 'Unavailable'
  return null
}

// The panel keeps references only until it closes. Nothing is stored in a save.
export function roster(g, kind, engine) {
  const ground = kind === 'ground'
  const blocked = message => ({ rows: [], limit: 0, message })
  if (!g?.campaign || !Array.isArray(g.squad) || g.campaign.endgame?.ended) return blocked('No active campaign.')
  if (inCoop(g, engine)) return blocked(soloOnly)
  if (g.campaign.encounter) return blocked('Finish the encounter first.')
  if (ground && (!g.site || !g.fob?.colony || g.site.occupied || g.site.status === 'lost'))
    return blocked('Visit your colony first.')
  if (!ground && (!g.campaign.ship?.hub || !Array.isArray(g.campaign.teams?.list)))
    return blocked('Open the Dropnauts roster first.')
  // An increase in CREW_TUNE must invalidate the entire pending selection
  // before the first native return, even when every single pick is eligible.
  const floor = ground ? 0 : engine.minimum()
  if (!Number.isInteger(floor) || (!ground && (floor < 1 || floor > 50)))
    return blocked('The ship roster limit is unavailable.')
  const minimum = ground ? 0 : Math.max(4, floor)
  const list = ground ? engine.militia(g) : engine.crew.list()
  if (!Array.isArray(list) || (!ground && (list.length !== g.squad.filter(u => !u.dead).length ||
      list.some(u => !g.squad.includes(u) || u.dead)))) return blocked(changed)
  const rows = []
  for (const u of list) {
    if (!u || u.id == null || u.side !== 'friendly' || u.dead || u.isVehicle || u.civilian) continue
    if (ground ? (!u.militia || u.gfAway || !Number.isInteger(u.militiaIndex)) : (u.militia || u.groundForces)) continue
    const record = ground ? g.fob.colony.militia?.[u.militiaIndex] : null
    const team = !ground && g.campaign.teams.list.find(t => t.ids?.includes(u.id))
    const why = ground ? groundBlock(g, u, record) : shipBlock(g, u, engine)
    rows.push({ u, record, name: u.name, team: team?.name, teamId: team?.id, why })
  }
  const available = rows.filter(row => !row.why).length
  const limit = ground ? available : Math.min(available, Math.max(0, list.length - minimum))
  return { rows, limit, minimum, message: !rows.length ? (ground ? 'No local Ground Forces on duty.' : 'No Dropnauts found.') :
    !ground && list.length <= minimum ? 'The ship needs at least ' + minimum + ' living Dropnauts.' : '' }
}

function returnToCrew(g, u, service) {
  const teams = g.campaign.teams.list.filter(t => t.ids.includes(u.id))
  const original = teams.map(t => t.ids)
  for (const t of teams) t.ids = t.ids.filter(id => id !== u.id)
  try {
    return service.fn(g, u)
  } finally {
    // Restore membership if the engine refused the return.
    if (g.squad.includes(u)) teams.forEach((t, i) => { t.ids = original[i] })
  }
}

function standDown(g, { u, record }) {
  // The colony uses array indices for orders and vehicle seats. Never splice
  // the ledger. A gone soldier no longer counts for upkeep, hiring or spawns.
  if (g.selected?.includes(u)) g.select(g.selected.filter(other => other !== u))
  record.gone = true
  u._counted = true
  u.extracted = true
  g.removeCivilian(u)
}

export function disband(g, kind, picked, engine) {
  if (!['ship', 'ground'].includes(kind) || !Array.isArray(picked) || !picked.length) return changed
  const { rows, message, limit } = roster(g, kind, engine)
  if (message) return message
  if (picked.length > limit || new Set(picked.map(row => row.u)).size !== picked.length) return changed
  // Recheck every identity and assignment before changing the first soldier.
  for (const p of picked) {
    const now = rows.find(row => row.u === p.u)
    if (!now || now.record !== p.record || now.name !== p.name ||
        now.teamId !== p.teamId || now.team !== p.team) return changed
    if (now.why) return now.name + ' • ' + now.why
  }
  if (kind === 'ground') {
    for (const row of picked) standDown(g, row)
    g.invalidateTargets?.()
    g.ui?.refreshRoster?.()
    globalThis.__sys?.get?.('colony')?.refreshMilitia?.(g)
    g.alert?.('Ground Forces stood down × ' + picked.length, 'info', 4)
  } else {
    for (const { u } of picked) {
      const why = returnToCrew(g, u, engine.service)
      if (why) return why
    }
    globalThis.__director?.updatePanel?.()
  }
  return null
}

export default async function setup(api) {
  const url = new URL('./assets/' + bundle, document.baseURI).href
  const loaded = performance.getEntriesByName(url).length ||
    [...document.querySelectorAll('link[rel="modulepreload"],script[src]')].some(el => (el.src || el.href) === url)
  const engine = loaded && engineFor(await import(url), api)
  if (!engine) throw new Error('Unsupported Dropnauts build. Disband Troops needs a compatibility update.')
  let game
  const order = api.registerOrder('disband', (g, kind, picked) =>
    g === game ? disband(g, kind, picked, engine) : changed)
  // A guest connection can start during review. Do not forward local roster
  // references to the host, even if the order would be refused there.
  const bind = installButtons(api, (g, kind) => roster(g, kind, engine), (g, kind, picked) =>
    inCoop(g, engine) ? soloOnly : order(g, kind, picked))
  api.registerSystem({
    name: 'roster',
    init(g) {
      if (!g?.campaign) return
      game = g
      bind(g)
    }
  })
  api.log('Disband Troops ready')
}
