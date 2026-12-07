import {
  MOROCCAN_REALMS,
  MOROCCAN_REGIONS,
  type MoroccanRealm,
} from './destinations';

export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type ArrowControlMode = 'simple' | 'dual';

export type GenieTrainedKey =
  | 'key_w'
  | 'key_a'
  | 'key_s'
  | 'key_d'
  | 'arrow_up'
  | 'arrow_down'
  | 'arrow_left'
  | 'arrow_right';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface WorldSetupPayload {
  event_type: 'world_setup';
  world_prompt: { text: string };
  reference_image?: {
    mime_type: 'image/jpeg';
    data: string;
  };
}

export interface ExplorerPassportState {
  xp: number;
  collectedStamps: string[]; // realm IDs
  visitedRegions: string[]; // region IDs from MOROCCAN_REGIONS
  visitedLandmarks: string[]; // realm IDs approached or explored
  unlockedDarija: string[]; // realm IDs
  totalSteps: number;
  expeditionsCompleted: number;
}

export interface ExpeditionSnapshot {
  realmName: string;
  region: string;
  durationSec: number;
  stepsWalked: number;
  discoveriesUnlocked: number;
  totalDiscoveries: number;
  xpEarned: number;
  stampEarned: boolean;
  stampTitle: string;
  darijaPhrase: string;
  darijaMeaning: string;
  itineraryUrl: string;
}

export interface LandmarkApproachResult {
  realm: MoroccanRealm;
  distanceKm: number;
}

export const GENIE_MAX_SESSION_SECONDS = 120;
export const WEBRTC_MAX_PAYLOAD_BYTES = 62_000; // Strictly below 64 KB WebRTC DataChannel cap
export const STEER_COOLDOWN_MS = 2_000;
export const LANDMARK_APPROACH_RADIUS_KM = 45;

// Morocco geographic bounds for the interactive explorer map
export const MOROCCO_MAP_BOUNDS = {
  minLat: 29.0,
  maxLat: 36.2,
  minLng: -10.8,
  maxLng: -2.2,
};

export function createInitialPassport(): ExplorerPassportState {
  return {
    xp: 0,
    collectedStamps: [],
    visitedRegions: [],
    visitedLandmarks: [],
    unlockedDarija: [],
    totalSteps: 0,
    expeditionsCompleted: 0,
  };
}

export function getExplorerRank(xp: number): {
  title: string;
  nextRankXp: number;
  level: number;
} {
  if (xp >= 1200) {
    return { title: 'Grand Atlas Cartographer', nextRankXp: 1600, level: 5 };
  }
  if (xp >= 700) {
    return { title: 'Sahara Caravan Guide', nextRankXp: 1200, level: 4 };
  }
  if (xp >= 350) {
    return { title: 'Medina Wayfinder', nextRankXp: 700, level: 3 };
  }
  if (xp >= 120) {
    return { title: 'Riad Wanderer', nextRankXp: 350, level: 2 };
  }
  return { title: 'Curious Traveller', nextRankXp: 120, level: 1 };
}

/**
 * Haversine distance in kilometers between two geographic coordinates.
 */
export function calculateDistanceKm(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Projects lat/lng coordinates into our 420x420 Moroccan cartographic SVG viewport.
 */
export function projectLatLngToSvg(point: LatLngPoint): { x: number; y: number } {
  const { minLat, maxLat, minLng, maxLng } = MOROCCO_MAP_BOUNDS;
  const x = 30 + ((point.lng - minLng) / (maxLng - minLng)) * 360;
  const y = 28 + ((maxLat - point.lat) / (maxLat - minLat)) * 364;
  return {
    x: Number(x.toFixed(1)),
    y: Number(y.toFixed(1)),
  };
}

/**
 * Inverse projection from SVG coordinates (0..420) back to Morocco lat/lng.
 */
export function unprojectSvgToLatLng(svgX: number, svgY: number): LatLngPoint {
  const { minLat, maxLat, minLng, maxLng } = MOROCCO_MAP_BOUNDS;
  const rawLng = minLng + ((svgX - 30) / 360) * (maxLng - minLng);
  const rawLat = maxLat - ((svgY - 28) / 364) * (maxLat - minLat);
  return {
    lat: Math.max(minLat + 0.2, Math.min(maxLat - 0.2, rawLat)),
    lng: Math.max(minLng + 0.2, Math.min(maxLng - 0.2, rawLng)),
  };
}

/**
 * Moves the explorer coordinate smoothly inside Morocco bounds via cardinal inputs.
 */
export function moveExplorerPosition(
  pos: LatLngPoint,
  direction: 'north' | 'south' | 'west' | 'east',
  stepDeg: number = 0.28,
): LatLngPoint {
  const { minLat, maxLat, minLng, maxLng } = MOROCCO_MAP_BOUNDS;
  let lat = pos.lat;
  let lng = pos.lng;

  if (direction === 'north') lat += stepDeg;
  if (direction === 'south') lat -= stepDeg;
  if (direction === 'west') lng -= stepDeg * 1.15;
  if (direction === 'east') lng += stepDeg * 1.15;

  return {
    lat: Math.max(minLat + 0.2, Math.min(maxLat - 0.2, Number(lat.toFixed(4)))),
    lng: Math.max(minLng + 0.2, Math.min(maxLng - 0.2, Number(lng.toFixed(4)))),
  };
}

/**
 * Finds the nearest Moroccan landmark within `radiusKm` of the explorer's map marker.
 */
export function findNearestApproachLandmark(
  pos: LatLngPoint,
  landmarks: MoroccanRealm[] = MOROCCAN_REALMS,
  radiusKm: number = LANDMARK_APPROACH_RADIUS_KM,
): LandmarkApproachResult | null {
  let closest: LandmarkApproachResult | null = null;
  for (const realm of landmarks) {
    const dist = calculateDistanceKm(pos, realm.coordinates);
    if (dist <= radiusKm && (!closest || dist < closest.distanceKm)) {
      closest = { realm, distanceKm: dist };
    }
  }
  return closest;
}

/**
 * Awards a regional stamp + marks the region & landmark as visited in the gamified progression system.
 */
export function awardLandmarkStampAndRegion(
  passport: ExplorerPassportState,
  realm: MoroccanRealm,
): {
  updatedPassport: ExplorerPassportState;
  xpEarned: number;
  isNewStamp: boolean;
  isNewRegion: boolean;
} {
  const isNewStamp = !passport.collectedStamps.includes(realm.id);
  const isNewRegion =
    Boolean(realm.regionId) && !passport.visitedRegions.includes(realm.regionId);
  const isNewLandmark = !passport.visitedLandmarks.includes(realm.id);

  const xpEarned = (isNewStamp ? 100 : 0) + (isNewRegion ? 60 : 0);

  return {
    xpEarned,
    isNewStamp,
    isNewRegion,
    updatedPassport: {
      ...passport,
      xp: passport.xp + xpEarned,
      collectedStamps: isNewStamp
        ? [...passport.collectedStamps, realm.id]
        : passport.collectedStamps,
      visitedRegions: isNewRegion
        ? [...passport.visitedRegions, realm.regionId]
        : passport.visitedRegions,
      visitedLandmarks: isNewLandmark
        ? [...passport.visitedLandmarks, realm.id]
        : passport.visitedLandmarks,
      unlockedDarija: !passport.unlockedDarija.includes(realm.id)
        ? [...passport.unlockedDarija, realm.id]
        : passport.unlockedDarija,
    },
  };
}

export function getRegionalProgressStats(passport: ExplorerPassportState): {
  visitedRegionCount: number;
  totalRegions: number;
  visitedLandmarkCount: number;
  totalLandmarks: number;
  completionPercent: number;
} {
  const totalRegions = MOROCCAN_REGIONS.length;
  const totalLandmarks = MOROCCAN_REALMS.length;
  const visitedRegionCount = MOROCCAN_REGIONS.filter((r) =>
    passport.visitedRegions.includes(r.id),
  ).length;
  const visitedLandmarkCount = MOROCCAN_REALMS.filter((m) =>
    passport.collectedStamps.includes(m.id),
  ).length;
  const completionPercent = Math.round(
    (visitedLandmarkCount / Math.max(1, totalLandmarks)) * 100,
  );

  return {
    visitedRegionCount,
    totalRegions,
    visitedLandmarkCount,
    totalLandmarks,
    completionPercent,
  };
}

/**
 * Validates and constructs a Genie-4-optimized continuous first-person world prompt.
 * Never silently substitutes fallback text when custom mode is chosen with empty input and no image.
 */
export function buildGenieWorldPrompt(options: {
  mode: 'preset' | 'custom';
  presetId?: string;
  customText?: string;
  hasUploadedPhoto?: boolean;
}): { ok: true; prompt: string; realm: MoroccanRealm } | { ok: false; error: string } {
  const fallbackRealm =
    MOROCCAN_REALMS.find((r) => r.id === options.presetId) ?? MOROCCAN_REALMS[0];

  if (options.mode === 'preset') {
    return {
      ok: true,
      prompt: fallbackRealm.worldPrompt,
      realm: fallbackRealm,
    };
  }

  const trimmed = (options.customText ?? '').trim();
  if (!trimmed && !options.hasUploadedPhoto) {
    return {
      ok: false,
      error:
        'Describe a Moroccan scene or upload a reference photo before starting your expedition.',
    };
  }

  if (trimmed.length > 0 && trimmed.length < 6 && !options.hasUploadedPhoto) {
    return {
      ok: false,
      error:
        'Please enter at least a short phrase (6+ characters) describing where you want to walk.',
    };
  }

  const baseScene = trimmed
    ? trimmed.replace(/\s+/g, ' ').slice(0, 460)
    : 'an authentic sunlit Moroccan courtyard and medina street with traditional architecture';

  const prompt = `Continuous first-person walking POV moving steadily forward through ${baseScene} in Morocco. Smooth forward motion from frame zero with no camera cuts, crisp architectural and natural textures, realistic footsteps and ambient environmental contact Foley only.`;

  const customRealm: MoroccanRealm = {
    ...fallbackRealm,
    id: 'custom-morocco-world',
    name: trimmed ? trimmed.slice(0, 38) : 'Uploaded Photo World',
    subtitle: options.hasUploadedPhoto
      ? 'Photo-Seeded Moroccan Realm'
      : 'Custom Moroccan Scene',
    region: 'Custom Atlas Expedition',
    stampTitle: 'Custom Medina Medallion',
    worldPrompt: prompt,
  };

  return {
    ok: true,
    prompt,
    realm: customRealm,
  };
}

/**
 * Builds and strictly validates the Genie 4 `world_setup` DataChannel payload:
 * - No `type` fields inside `world_prompt` or `reference_image`
 * - Total JSON serialized UTF-8 byte size strictly under 62,000 bytes (< 64 KB WebRTC limit)
 */
export function createWorldSetupPayload(
  worldPrompt: string,
  base64JpegData?: string | null,
):
  | { ok: true; payload: WorldSetupPayload; byteLength: number }
  | { ok: false; error: string } {
  const cleanPrompt = worldPrompt.trim();
  if (!cleanPrompt) {
    return { ok: false, error: 'World prompt cannot be empty.' };
  }

  const payload: WorldSetupPayload = {
    event_type: 'world_setup',
    world_prompt: { text: cleanPrompt },
  };

  if (base64JpegData) {
    const stripped = base64JpegData
      .replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '')
      .trim();
    if (!stripped) {
      return { ok: false, error: 'Uploaded reference image data is empty.' };
    }
    payload.reference_image = {
      mime_type: 'image/jpeg',
      data: stripped,
    };
  }

  const jsonString = JSON.stringify(payload);
  const byteLength = new TextEncoder().encode(jsonString).byteLength;

  if (byteLength > WEBRTC_MAX_PAYLOAD_BYTES) {
    return {
      ok: false,
      error: `Reference image is too large for WebRTC DataChannel (${Math.round(byteLength / 1024)} KB > 60 KB limit). Please choose another photo.`,
    };
  }

  return { ok: true, payload, byteLength };
}

/**
 * Maps browser keyboard events to Genie 4 trained movement/camera keys or custom discovery impulses.
 */
export function mapKeyboardEventToAction(
  code: string,
  arrowMode: ArrowControlMode,
):
  | { kind: 'move'; genieKey: GenieTrainedKey }
  | { kind: 'discover'; slotIndex: 0 | 1 | 2 }
  | { kind: 'pause' }
  | { kind: 'mute' }
  | null {
  switch (code) {
    case 'KeyW':
      return { kind: 'move', genieKey: 'key_w' };
    case 'KeyS':
      return { kind: 'move', genieKey: 'key_s' };
    case 'KeyA':
      return { kind: 'move', genieKey: 'key_a' };
    case 'KeyD':
      return { kind: 'move', genieKey: 'key_d' };
    case 'ArrowUp':
      return {
        kind: 'move',
        genieKey: arrowMode === 'simple' ? 'key_w' : 'arrow_up',
      };
    case 'ArrowDown':
      return {
        kind: 'move',
        genieKey: arrowMode === 'simple' ? 'key_s' : 'arrow_down',
      };
    case 'ArrowLeft':
      return { kind: 'move', genieKey: 'arrow_left' };
    case 'ArrowRight':
      return { kind: 'move', genieKey: 'arrow_right' };
    case 'KeyI':
      return { kind: 'move', genieKey: 'arrow_up' };
    case 'KeyK':
      return { kind: 'move', genieKey: 'arrow_down' };
    case 'KeyJ':
      return { kind: 'move', genieKey: 'arrow_left' };
    case 'KeyL':
      return { kind: 'move', genieKey: 'arrow_right' };
    case 'Space':
      return { kind: 'discover', slotIndex: 0 };
    case 'KeyE':
      return { kind: 'discover', slotIndex: 1 };
    case 'KeyQ':
      return { kind: 'discover', slotIndex: 2 };
    case 'Escape':
    case 'KeyP':
      return { kind: 'pause' };
    case 'KeyM':
      return { kind: 'mute' };
    default:
      return null;
  }
}

export function canTriggerSteer(nowMs: number, cooldownUntilMs: number): boolean {
  return nowMs >= cooldownUntilMs;
}

export function formatCountdown(remainingSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(remainingSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function applyExpeditionRewards(
  passport: ExplorerPassportState,
  realm: MoroccanRealm,
  unlockedDiscoveryIds: string[],
  stepsWalked: number,
): {
  updatedPassport: ExplorerPassportState;
  xpEarned: number;
  stampEarned: boolean;
} {
  const discoveryXp = realm.discoveries
    .filter((d) => unlockedDiscoveryIds.includes(d.id))
    .reduce((sum, d) => sum + d.xpReward, 0);

  const stepXp = Math.min(80, Math.floor(stepsWalked * 2));
  const stampEarned = unlockedDiscoveryIds.length >= 1 || stepsWalked >= 10;
  const isNewStamp = stampEarned && !passport.collectedStamps.includes(realm.id);
  const isNewRegion =
    stampEarned &&
    realm.id !== 'custom-morocco-world' &&
    Boolean(realm.regionId) &&
    !passport.visitedRegions.includes(realm.regionId);

  const stampBonusXp = isNewStamp ? 100 : stampEarned ? 25 : 0;
  const regionBonusXp = isNewRegion ? 60 : 0;

  const xpEarned = discoveryXp + stepXp + stampBonusXp + regionBonusXp;

  const collectedStamps =
    stampEarned && !passport.collectedStamps.includes(realm.id)
      ? [...passport.collectedStamps, realm.id]
      : passport.collectedStamps;

  const visitedRegions = isNewRegion
    ? [...passport.visitedRegions, realm.regionId]
    : passport.visitedRegions;

  const visitedLandmarks = !passport.visitedLandmarks.includes(realm.id)
    ? [...passport.visitedLandmarks, realm.id]
    : passport.visitedLandmarks;

  const unlockedDarija = !passport.unlockedDarija.includes(realm.id)
    ? [...passport.unlockedDarija, realm.id]
    : passport.unlockedDarija;

  return {
    xpEarned,
    stampEarned,
    updatedPassport: {
      xp: passport.xp + xpEarned,
      collectedStamps,
      visitedRegions,
      visitedLandmarks,
      unlockedDarija,
      totalSteps: passport.totalSteps + stepsWalked,
      expeditionsCompleted: passport.expeditionsCompleted + 1,
    },
  };
}
