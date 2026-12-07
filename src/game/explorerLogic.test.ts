import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyExpeditionRewards,
  awardLandmarkStampAndRegion,
  buildGenieWorldPrompt,
  calculateDistanceKm,
  canTriggerSteer,
  createInitialPassport,
  createWorldSetupPayload,
  findNearestApproachLandmark,
  formatCountdown,
  getExplorerRank,
  getRegionalProgressStats,
  mapKeyboardEventToAction,
  moveExplorerPosition,
  projectLatLngToSvg,
  unprojectSvgToLatLng,
  WEBRTC_MAX_PAYLOAD_BYTES,
} from './explorerLogic';
import { MOROCCAN_REALMS, MOROCCAN_REGIONS } from './destinations';
import { buildDestinationWeatherSummary, evaluateBestMoment } from './weatherLogic';

test('preset world prompt resolves curated Moroccan realm cleanly', () => {
  const res = buildGenieWorldPrompt({
    mode: 'preset',
    presetId: 'chefchaouen-blue',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.realm.id, 'chefchaouen-blue');
    assert.match(res.prompt, /Chefchaouen/);
    assert.match(res.prompt, /first-person/i);
  }
});

test('custom world prompt rejects empty input when no photo is uploaded', () => {
  const res = buildGenieWorldPrompt({
    mode: 'custom',
    customText: '   ',
    hasUploadedPhoto: false,
  });
  assert.equal(res.ok, false);
});

test('custom world prompt accepts photo-only or valid scene description', () => {
  const photoOnly = buildGenieWorldPrompt({
    mode: 'custom',
    customText: '',
    hasUploadedPhoto: true,
  });
  assert.equal(photoOnly.ok, true);

  const customScene = buildGenieWorldPrompt({
    mode: 'custom',
    customText: 'Ait Benhaddou earthen kasbah bridge at golden sunrise',
    hasUploadedPhoto: false,
  });
  assert.equal(customScene.ok, true);
  if (customScene.ok) {
    assert.match(customScene.prompt, /Ait Benhaddou/);
  }
});

test('createWorldSetupPayload enforces strict protobuf schema without type fields and checks 64KB cap', () => {
  const smallBase64 = Buffer.alloc(12_000, 1).toString('base64');
  const valid = createWorldSetupPayload('Walk through Marrakech medina', smallBase64);
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.payload.event_type, 'world_setup');
    assert.equal('type' in valid.payload.world_prompt, false);
    assert.ok(valid.payload.reference_image);
    assert.equal('type' in valid.payload.reference_image, false);
    assert.equal(valid.payload.reference_image.mime_type, 'image/jpeg');
    assert.ok(valid.byteLength < WEBRTC_MAX_PAYLOAD_BYTES);
  }

  const hugeBase64 = Buffer.alloc(55_000, 2).toString('base64');
  const oversized = createWorldSetupPayload('Walk through Marrakech medina', hugeBase64);
  assert.equal(oversized.ok, false);
});

test('keyboard mapping supports simple arrows (walk + turn) and dual stick modes plus Space/E/Q actions', () => {
  assert.deepEqual(mapKeyboardEventToAction('ArrowUp', 'simple'), {
    kind: 'move',
    genieKey: 'key_w',
  });
  assert.deepEqual(mapKeyboardEventToAction('ArrowUp', 'dual'), {
    kind: 'move',
    genieKey: 'arrow_up',
  });
  assert.deepEqual(mapKeyboardEventToAction('ArrowLeft', 'simple'), {
    kind: 'move',
    genieKey: 'arrow_left',
  });
  assert.deepEqual(mapKeyboardEventToAction('Space', 'simple'), {
    kind: 'discover',
    slotIndex: 0,
  });
  assert.deepEqual(mapKeyboardEventToAction('KeyE', 'simple'), {
    kind: 'discover',
    slotIndex: 1,
  });
  assert.deepEqual(mapKeyboardEventToAction('Escape', 'simple'), {
    kind: 'pause',
  });
});

test('expedition rewards unlock cultural stamps, visited regions, Darija vocabulary, and advance explorer ranks', () => {
  const initial = createInitialPassport();
  const sahara = MOROCCAN_REALMS[0];

  const { updatedPassport, xpEarned, stampEarned } = applyExpeditionRewards(
    initial,
    sahara,
    [sahara.discoveries[0].id],
    15,
  );

  assert.equal(stampEarned, true);
  assert.equal(xpEarned, 60 + 30 + 100 + 60); // 60 discovery + 30 steps + 100 first stamp + 60 new region
  assert.deepEqual(updatedPassport.collectedStamps, ['sahara-merzouga']);
  assert.deepEqual(updatedPassport.visitedRegions, ['draa-tafilalet']);
  assert.deepEqual(updatedPassport.unlockedDarija, ['sahara-merzouga']);

  const rank = getExplorerRank(updatedPassport.xp);
  assert.equal(rank.level, 2);
  assert.equal(rank.title, 'Riad Wanderer');
});

test('map proximity detection triggers landmark discovery popup and awards region stamp only once per region', () => {
  const marrakech = MOROCCAN_REALMS.find((r) => r.id === 'marrakech-medina')!;
  const nearMarrakech = {
    lat: marrakech.coordinates.lat + 0.08,
    lng: marrakech.coordinates.lng - 0.05,
  };

  const hit = findNearestApproachLandmark(nearMarrakech, MOROCCAN_REALMS, 45);
  assert.ok(hit);
  assert.equal(hit.realm.id, 'marrakech-medina');
  assert.ok(hit.distanceKm < 20);

  // Far ocean position should not trigger any landmark
  const emptySea = { lat: 33.5, lng: -10.5 };
  assert.equal(findNearestApproachLandmark(emptySea, MOROCCAN_REALMS, 45), null);

  // Stamp & region progression tracking
  const p0 = createInitialPassport();
  const firstVisit = awardLandmarkStampAndRegion(p0, marrakech);
  assert.equal(firstVisit.isNewStamp, true);
  assert.equal(firstVisit.isNewRegion, true);
  assert.equal(firstVisit.xpEarned, 160);

  // Visiting Essaouira (same Marrakech-Safi region) awards stamp XP only, not duplicate region bonus
  const essaouira = MOROCCAN_REALMS.find((r) => r.id === 'essaouira-ramparts')!;
  const secondInSameRegion = awardLandmarkStampAndRegion(
    firstVisit.updatedPassport,
    essaouira,
  );
  assert.equal(secondInSameRegion.isNewStamp, true);
  assert.equal(secondInSameRegion.isNewRegion, false);
  assert.equal(secondInSameRegion.xpEarned, 100);

  const stats = getRegionalProgressStats(secondInSameRegion.updatedPassport);
  assert.equal(stats.visitedRegionCount, 1);
  assert.equal(stats.visitedLandmarkCount, 2);
  assert.equal(stats.totalRegions, MOROCCAN_REGIONS.length);
  assert.equal(stats.totalLandmarks, MOROCCAN_REALMS.length);
});

test('map explorer movement, projection round-trip, and haversine distance behave accurately', () => {
  const start = { lat: 31.6, lng: -7.9 };
  const movedNorth = moveExplorerPosition(start, 'north', 0.5);
  assert.ok(movedNorth.lat > start.lat);
  assert.ok(calculateDistanceKm(start, movedNorth) > 40);

  const svgPt = projectLatLngToSvg(start);
  const back = unprojectSvgToLatLng(svgPt.x, svgPt.y);
  assert.ok(Math.abs(back.lat - start.lat) < 0.05);
  assert.ok(Math.abs(back.lng - start.lng) < 0.05);
});

test('weather forecast and best moment evaluator differentiate Sahara summer midday from spring golden hour', () => {
  const saharaHotMidday = buildDestinationWeatherSummary({
    zone: 'sahara',
    dateIso: '2026-07-15',
    timeOfDay: 'midday',
  });
  const saharaSpringGolden = buildDestinationWeatherSummary({
    zone: 'sahara',
    dateIso: '2026-04-12',
    timeOfDay: 'golden',
  });

  assert.ok(saharaHotMidday.tempC > saharaSpringGolden.tempC);
  assert.ok(saharaSpringGolden.bestMoment.score > saharaHotMidday.bestMoment.score);
  assert.equal(saharaSpringGolden.hourlyForecast.length, 5);
  assert.equal(saharaSpringGolden.dailyForecast.length, 7);

  const optimalEval = evaluateBestMoment('imperial', 23, 10, 5, 'morning');
  assert.equal(optimalEval.badge, 'Optimal');
});

test('steering cooldown and timer formatting behave deterministically', () => {
  assert.equal(canTriggerSteer(1500, 2000), false);
  assert.equal(canTriggerSteer(2000, 2000), true);
  assert.equal(formatCountdown(120), '02:00');
  assert.equal(formatCountdown(65.2), '01:06');
  assert.equal(formatCountdown(0), '00:00');
});
