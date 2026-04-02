/**
 * Asset Data - Mock maintenance assets for Singapore MRT
 * IA (Infrastructure Asset): Physical Score + Defect/Reliability Score
 * OA (Operation Asset): Physical Score + Functional Score + Reliability Score
 * Pass/Fail: Fail if ANY score > its baseline
 */

import { STATIONS, SEGMENTS, LINE_STATION_ORDER } from './mrtData.js'

export const IA_SYSTEMS = [
  { system: 'Track', subSystems: ['Rails', 'Sleepers', 'Ballast', 'Third Rail'] },
  { system: 'Tunnel Structure', subSystems: ['Tunnel Lining', 'Drainage', 'Ventilation'] },
  { system: 'Civil', subSystems: ['Platform Structure', 'Staircase', 'Concourse'] },
]

export const OA_SYSTEMS = [
  { system: 'HVAC', subSystems: ['Chillers', 'AHU', 'Cooling Towers'] },
  { system: 'Lifts', subSystems: ['Passenger Lifts', 'Service Lifts', 'Escalators'] },
  { system: 'Fire Safety', subSystems: ['Extinguishers', 'Sprinklers', 'Alarms', 'Emergency Lighting'] },
  { system: 'Electrical', subSystems: ['Switchgear', 'Transformers', 'UPS'] },
  { system: 'Security', subSystems: ['CCTV', 'Motion Sensors'] },
  { system: 'Access Control', subSystems: ['Fare Gates', 'Ticket Machines'] },
]

// Simple deterministic pseudo-random (seeded)
function seededRand(seed) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

let _seed = 1
function nextRand() {
  return seededRand(_seed++)
}

function randBetween(min, max) {
  return min + nextRand() * (max - min)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function computePassFail(asset) {
  if (asset.type === 'IA') {
    if (asset.physicalScore > asset.physicalBaseline) return 'Fail'
    if (asset.defectScore > asset.defectBaseline) return 'Fail'
    return 'Pass'
  } else {
    if (asset.physicalScore > asset.physicalBaseline) return 'Fail'
    if (asset.functionalScore > asset.functionalBaseline) return 'Fail'
    if (asset.reliabilityScore > asset.reliabilityBaseline) return 'Fail'
    return 'Pass'
  }
}

let _assetCounter = 1

function makeIA(locationId, system, subSystem, description, forceFail = false) {
  const id = `IA-${String(_assetCounter++).padStart(4, '0')}`
  const physicalBaseline = round2(randBetween(2.0, 4.5))
  const defectBaseline = round2(randBetween(2.0, 4.5))

  let physicalScore, defectScore
  if (forceFail) {
    // At least one score fails
    const failWhich = nextRand() < 0.5 ? 'physical' : 'defect'
    physicalScore = failWhich === 'physical'
      ? round2(physicalBaseline + randBetween(0.3, 1.5))
      : round2(physicalBaseline - randBetween(0.1, 0.8))
    defectScore = failWhich === 'defect'
      ? round2(defectBaseline + randBetween(0.3, 1.5))
      : round2(defectBaseline - randBetween(0.1, 0.8))
  } else {
    physicalScore = round2(physicalBaseline - randBetween(0.1, 0.8))
    defectScore = round2(defectBaseline - randBetween(0.1, 0.8))
  }

  const asset = {
    id, locationId, type: 'IA', name: `${subSystem} Unit ${String(_assetCounter % 10 + 1)}`,
    system, subSystem, description,
    physicalScore, physicalBaseline, defectScore, defectBaseline,
    passFail: 'Pass'
  }
  asset.passFail = computePassFail(asset)
  return asset
}

function makeOA(locationId, system, subSystem, description, forceFail = false) {
  const id = `OA-${String(_assetCounter++).padStart(4, '0')}`
  const physicalBaseline = round2(randBetween(2.0, 4.5))
  const functionalBaseline = round2(randBetween(2.0, 4.5))
  const reliabilityBaseline = round2(randBetween(2.0, 4.5))

  let physicalScore, functionalScore, reliabilityScore
  if (forceFail) {
    const failIdx = Math.floor(nextRand() * 3)
    physicalScore = failIdx === 0
      ? round2(physicalBaseline + randBetween(0.3, 1.5))
      : round2(physicalBaseline - randBetween(0.1, 0.8))
    functionalScore = failIdx === 1
      ? round2(functionalBaseline + randBetween(0.3, 1.5))
      : round2(functionalBaseline - randBetween(0.1, 0.8))
    reliabilityScore = failIdx === 2
      ? round2(reliabilityBaseline + randBetween(0.3, 1.5))
      : round2(reliabilityBaseline - randBetween(0.1, 0.8))
  } else {
    physicalScore = round2(physicalBaseline - randBetween(0.1, 0.8))
    functionalScore = round2(functionalBaseline - randBetween(0.1, 0.8))
    reliabilityScore = round2(reliabilityBaseline - randBetween(0.1, 0.8))
  }

  const asset = {
    id, locationId, type: 'OA', name: `${subSystem} Unit ${String(_assetCounter % 10 + 1)}`,
    system, subSystem, description,
    physicalScore, physicalBaseline, functionalScore, functionalBaseline,
    reliabilityScore, reliabilityBaseline,
    passFail: 'Pass'
  }
  asset.passFail = computePassFail(asset)
  return asset
}

// Pick random item from array using seeded rand
function pickRandom(arr) {
  return arr[Math.floor(nextRand() * arr.length)]
}

function shouldFail() {
  return nextRand() < 0.20 // 20% fail rate
}

// Generate assets for a station
function generateStationAssets(stationId) {
  const assets = []

  // 2–4 IA assets
  const iaCount = 2 + Math.floor(nextRand() * 3) // 2, 3, or 4
  for (let i = 0; i < iaCount; i++) {
    const sys = pickRandom(IA_SYSTEMS)
    const subSys = pickRandom(sys.subSystems)
    assets.push(makeIA(stationId, sys.system, subSys, `${subSys} at station platform`, shouldFail()))
  }

  // 3–6 OA assets
  const oaCount = 3 + Math.floor(nextRand() * 4) // 3, 4, 5, or 6
  const usedOaSystems = new Set()
  for (let i = 0; i < oaCount; i++) {
    let sys = pickRandom(OA_SYSTEMS)
    // try to diversify systems
    let attempts = 0
    while (usedOaSystems.has(sys.system) && attempts < 5) {
      sys = pickRandom(OA_SYSTEMS)
      attempts++
    }
    usedOaSystems.add(sys.system)
    const subSys = pickRandom(sys.subSystems)
    assets.push(makeOA(stationId, sys.system, subSys, `${subSys} serving station operations`, shouldFail()))
  }

  return assets
}

// Generate assets for a segment
function generateSegmentAssets(segmentId) {
  const assets = []

  // 2–4 IA assets only for segments
  const count = 2 + Math.floor(nextRand() * 3)
  for (let i = 0; i < count; i++) {
    const sys = pickRandom(IA_SYSTEMS)
    const subSys = pickRandom(sys.subSystems)
    assets.push(makeIA(segmentId, sys.system, subSys, `${subSys} along track segment`, shouldFail()))
  }

  return assets
}

// Build ASSETS_BY_LOCATION
export const ASSETS_BY_LOCATION = {}

// Collect unique station IDs across all lines
const allStationIds = new Set()
for (const ids of Object.values(LINE_STATION_ORDER)) {
  ids.forEach(id => allStationIds.add(id))
}

// Generate station assets
for (const stationId of allStationIds) {
  ASSETS_BY_LOCATION[stationId] = generateStationAssets(stationId)
}

// Generate segment assets
for (const seg of SEGMENTS) {
  ASSETS_BY_LOCATION[seg.id] = generateSegmentAssets(seg.id)
}

// Helper exports
export function getAllAssets() {
  const all = []
  for (const [locationId, assets] of Object.entries(ASSETS_BY_LOCATION)) {
    assets.forEach(a => all.push({ ...a, locationId }))
  }
  return all
}

export function getAssetsByLocation(locationId) {
  return ASSETS_BY_LOCATION[locationId] || []
}

export function getFailingAssets(locationId) {
  return (ASSETS_BY_LOCATION[locationId] || []).filter(a => a.passFail === 'Fail')
}

// Summary helper: given a locationId and optional filters, compute pass/fail status
export function getLocationStatus(locationId, { assetType = null, system = null } = {}) {
  let assets = ASSETS_BY_LOCATION[locationId] || []
  if (!assets.length) return 'none'

  if (assetType && assetType !== 'Both') {
    assets = assets.filter(a => a.type === assetType)
  }
  if (system) {
    assets = assets.filter(a => a.system === system)
  }
  if (!assets.length) return 'none'

  return assets.some(a => a.passFail === 'Fail') ? 'fail' : 'pass'
}
