/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  MOROCCAN_REALMS,
  MOROCCAN_REGIONS,
  type MoroccanRealm,
} from './game/destinations';
import {
  applyExpeditionRewards,
  awardLandmarkStampAndRegion,
  buildGenieWorldPrompt,
  createInitialPassport,
  GENIE_MAX_SESSION_SECONDS,
  getRegionalProgressStats,
  mapKeyboardEventToAction,
  STEER_COOLDOWN_MS,
  type ArrowControlMode,
  type ExpeditionSnapshot,
  type ExplorerPassportState,
  type GameScreenState,
  type GenieTrainedKey,
  type LatLngPoint,
} from './game/explorerLogic';
import {
  formatIsoDateLocal,
  type TimeOfDayId,
} from './game/weatherLogic';
import {
  compressImageForGenieWebRTC,
  type CompressedReferenceImage,
} from './utils/imageCompressor';
import {
  playDiscoveryChime,
  playStampFanfare,
  playStepPulse,
} from './utils/soundEffects';
import { TitleStage } from './components/TitleStage';
import { PlayingHud } from './components/PlayingHud';
import {
  ExpeditionCompleteModal,
  PassportModal,
  PauseModal,
} from './components/StatusModals';
import { MoroccoMapOverlay } from './components/MoroccoMapOverlay';

const PASSPORT_STORAGE_KEY = 'morocco_ai_tour_explorer_passport_v2';

function loadSavedPassport(): ExplorerPassportState {
  try {
    const raw = localStorage.getItem(PASSPORT_STORAGE_KEY);
    if (!raw) return createInitialPassport();
    const parsed = JSON.parse(raw) as Partial<ExplorerPassportState>;
    return {
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      collectedStamps: Array.isArray(parsed.collectedStamps)
        ? parsed.collectedStamps
        : [],
      visitedRegions: Array.isArray(parsed.visitedRegions)
        ? parsed.visitedRegions
        : [],
      visitedLandmarks: Array.isArray(parsed.visitedLandmarks)
        ? parsed.visitedLandmarks
        : [],
      unlockedDarija: Array.isArray(parsed.unlockedDarija)
        ? parsed.unlockedDarija
        : [],
      totalSteps: typeof parsed.totalSteps === 'number' ? parsed.totalSteps : 0,
      expeditionsCompleted:
        typeof parsed.expeditionsCompleted === 'number'
          ? parsed.expeditionsCompleted
          : 0,
    };
  } catch {
    return createInitialPassport();
  }
}

export default function App() {
  const initialAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [screenState, setScreenState] = useState<GameScreenState>(
    initialAutostart ? 'playing' : 'title',
  );
  const [mode, setMode] = useState<'preset' | 'custom'>('preset');
  const [selectedRealmId, setSelectedRealmId] = useState<string>(
    MOROCCAN_REALMS[0].id,
  );
  const [customText, setCustomText] = useState<string>('');
  const [uploadedImage, setUploadedImage] =
    useState<CompressedReferenceImage | null>(null);
  const [isCompressingImage, setIsCompressingImage] = useState<boolean>(false);
  const [seedWithPresetPhoto, setSeedWithPresetPhoto] =
    useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [passport, setPassport] =
    useState<ExplorerPassportState>(loadSavedPassport);
  const [passportOpen, setPassportOpen] = useState<boolean>(false);
  const [mapOverlayOpen, setMapOverlayOpen] = useState<boolean>(false);
  const [explorerPosition, setExplorerPosition] = useState<LatLngPoint>({
    lat: 32.1,
    lng: -6.2,
  });
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    formatIsoDateLocal(new Date()),
  );
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDayId>('golden');
  const [muted, setMuted] = useState<boolean>(false);
  const [arrowMode, setArrowMode] = useState<ArrowControlMode>('simple');

  // Active expedition state
  const [activeRealm, setActiveRealm] = useState<MoroccanRealm>(
    MOROCCAN_REALMS[0],
  );
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    GENIE_MAX_SESSION_SECONDS,
  );
  const [stepsWalked, setStepsWalked] = useState<number>(0);
  const [sessionXp, setSessionXp] = useState<number>(0);
  const [unlockedDiscoveries, setUnlockedDiscoveries] = useState<string[]>([]);
  const [activeKeys, setActiveKeys] = useState<Set<GenieTrainedKey>>(new Set());
  const [steerCooldownActive, setSteerCooldownActive] =
    useState<boolean>(false);
  const [lastToast, setLastToast] = useState<string | null>(null);
  const [discoverySignal, setDiscoverySignal] = useState<{
    slotIndex: 0 | 1 | 2;
    nonce: number;
  } | null>(null);
  const [steerSignal, setSteerSignal] = useState<{
    prompt: string;
    nonce: number;
  } | null>(null);
  const [endSnapshot, setEndSnapshot] = useState<ExpeditionSnapshot | null>(
    null,
  );

  // Refs for decoupled loops & keyboard focus-loss hygiene
  const heldKeysRef = useRef<Set<GenieTrainedKey>>(new Set());
  const screenStateRef = useRef<GameScreenState>(screenState);
  const mutedRef = useRef<boolean>(muted);
  const arrowModeRef = useRef<ArrowControlMode>(arrowMode);
  const activeRealmRef = useRef<MoroccanRealm>(activeRealm);
  const stepsWalkedRef = useRef<number>(stepsWalked);
  const unlockedDiscoveriesRef = useRef<string[]>(unlockedDiscoveries);
  const remainingSecondsRef = useRef<number>(remainingSeconds);
  const mapOverlayOpenRef = useRef<boolean>(mapOverlayOpen);
  const steerCooldownTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const stepAccumRef = useRef<number>(0);

  screenStateRef.current = screenState;
  mutedRef.current = muted;
  arrowModeRef.current = arrowMode;
  activeRealmRef.current = activeRealm;
  stepsWalkedRef.current = stepsWalked;
  unlockedDiscoveriesRef.current = unlockedDiscoveries;
  remainingSecondsRef.current = remainingSeconds;
  mapOverlayOpenRef.current = mapOverlayOpen;

  // Mirror game state to document.body.dataset.state synchronously
  useEffect(() => {
    document.body.dataset.state = screenState;
  }, [screenState]);

  // Persist passport locally
  useEffect(() => {
    try {
      localStorage.setItem(PASSPORT_STORAGE_KEY, JSON.stringify(passport));
    } catch {
      // Ignore storage quota errors
    }
  }, [passport]);

  const showToast = useCallback((msg: string) => {
    setLastToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setLastToast(null);
    }, 3400);
  }, []);

  const releaseAllHeldKeys = useCallback(() => {
    if (heldKeysRef.current.size === 0) return;
    heldKeysRef.current.clear();
    setActiveKeys(new Set());
  }, []);

  const completeExpedition = useCallback(() => {
    if (screenStateRef.current === 'gameover') return;
    releaseAllHeldKeys();

    const realm = activeRealmRef.current;
    const unlocked = unlockedDiscoveriesRef.current;
    const steps = stepsWalkedRef.current;
    const elapsed = Math.max(
      1,
      GENIE_MAX_SESSION_SECONDS - Math.floor(remainingSecondsRef.current),
    );

    const { updatedPassport, xpEarned, stampEarned } = applyExpeditionRewards(
      passport,
      realm,
      unlocked,
      steps,
    );

    setPassport(updatedPassport);
    setEndSnapshot({
      realmName: realm.name,
      region: realm.region,
      durationSec: elapsed,
      stepsWalked: steps,
      discoveriesUnlocked: unlocked.length,
      totalDiscoveries: realm.discoveries.length,
      xpEarned,
      stampEarned,
      stampTitle: realm.stampTitle,
      darijaPhrase: `${realm.darija.latin} (${realm.darija.arabic})`,
      darijaMeaning: realm.darija.meaning,
      itineraryUrl: realm.itinerarySlug,
    });

    setMapOverlayOpen(false);
    document.body.dataset.state = 'gameover';
    setScreenState('gameover');
    playStampFanfare(mutedRef.current);
  }, [passport, releaseAllHeldKeys]);

  const startExpeditionWithRealm = useCallback(
    (overrideRealmId?: string) => {
      const targetRealmId = overrideRealmId ?? selectedRealmId;
      const targetMode = overrideRealmId ? 'preset' : mode;
      const promptCheck = buildGenieWorldPrompt({
        mode: targetMode,
        presetId: targetRealmId,
        customText,
        hasUploadedPhoto: Boolean(uploadedImage),
      });

      if (!promptCheck.ok) {
        setValidationError(promptCheck.error);
        return;
      }

      if (overrideRealmId) {
        setMode('preset');
        setSelectedRealmId(overrideRealmId);
      }

      setValidationError(null);
      setPassportOpen(false);
      setMapOverlayOpen(false);
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      heldKeysRef.current.clear();
      stepAccumRef.current = 0;
      setActiveKeys(new Set());
      setActiveRealm(promptCheck.realm);
      setExplorerPosition({ ...promptCheck.realm.coordinates });
      setRemainingSeconds(GENIE_MAX_SESSION_SECONDS);
      setStepsWalked(0);
      setSessionXp(0);
      setUnlockedDiscoveries([]);
      setDiscoverySignal(null);
      setSteerSignal(
        targetMode === 'custom' && customText.trim()
          ? { prompt: customText.trim(), nonce: Date.now() }
          : null,
      );
      setEndSnapshot(null);

      // Immediate synchronous state transition (t = 0ms)
      document.body.dataset.state = 'playing';
      setScreenState('playing');
    },
    [customText, mode, selectedRealmId, uploadedImage],
  );

  // Countdown timer while playing
  useEffect(() => {
    if (screenState !== 'playing') return;

    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 0.25) {
          completeExpedition();
          return 0;
        }
        return Math.max(0, prev - 0.25);
      });
    }, 250);

    return () => window.clearInterval(interval);
  }, [completeExpedition, screenState]);

  const handleStepDistance = useCallback((deltaSteps: number) => {
    if (screenStateRef.current !== 'playing') return;
    setStepsWalked((s) => s + deltaSteps);
    setSessionXp((xp) => xp + deltaSteps * 1.5);
    stepAccumRef.current += deltaSteps;
    if (stepAccumRef.current >= 1) {
      stepAccumRef.current -= 1;
      playStepPulse(mutedRef.current);
    }
  }, []);

  const handleVirtualKeyDown = useCallback((key: GenieTrainedKey) => {
    if (screenStateRef.current !== 'playing' || mapOverlayOpenRef.current) return;
    if (heldKeysRef.current.has(key)) return;

    heldKeysRef.current.add(key);
    setActiveKeys(new Set(heldKeysRef.current));
  }, []);

  const handleVirtualKeyUp = useCallback((key: GenieTrainedKey) => {
    if (!heldKeysRef.current.has(key)) return;
    heldKeysRef.current.delete(key);
    setActiveKeys(new Set(heldKeysRef.current));
  }, []);

  const startSteerCooldownWindow = useCallback(() => {
    setSteerCooldownActive(true);
    if (steerCooldownTimerRef.current) {
      window.clearTimeout(steerCooldownTimerRef.current);
    }
    steerCooldownTimerRef.current = window.setTimeout(() => {
      setSteerCooldownActive(false);
    }, STEER_COOLDOWN_MS);
  }, []);

  const handleTriggerDiscovery = useCallback(
    (slotIndex: 0 | 1 | 2) => {
      if (screenStateRef.current !== 'playing' || steerCooldownActive) return;
      const realm = activeRealmRef.current;
      const disc = realm.discoveries[slotIndex];
      if (!disc) return;

      startSteerCooldownWindow();
      setDiscoverySignal({ slotIndex, nonce: Date.now() });
      playDiscoveryChime(mutedRef.current);

      const alreadyUnlocked = unlockedDiscoveriesRef.current.includes(disc.id);
      if (!alreadyUnlocked) {
        setUnlockedDiscoveries((prev) => [...prev, disc.id]);
        setSessionXp((xp) => xp + disc.xpReward);
        showToast(
          `Landmark Discovered: ${disc.label} (+${disc.xpReward} XP) · "${realm.darija.latin}"`,
        );
      } else {
        showToast(`Spotlighted: ${disc.label}`);
      }
    },
    [showToast, startSteerCooldownWindow, steerCooldownActive],
  );

  const handleCustomSteer = useCallback(
    (promptText: string) => {
      if (screenStateRef.current !== 'playing' || steerCooldownActive) return;
      startSteerCooldownWindow();
      setSteerSignal({ prompt: promptText, nonce: Date.now() });
      playDiscoveryChime(mutedRef.current);
      setSessionXp((xp) => xp + 25);
      showToast(`Steered 3D scene: "${promptText}" (+25 XP)`);
    },
    [showToast, startSteerCooldownWindow, steerCooldownActive],
  );

  const handleApproachLandmarkOnMap = useCallback(
    (realm: MoroccanRealm) => {
      setPassport((prev) => {
        const res = awardLandmarkStampAndRegion(prev, realm);
        if (res.isNewStamp || res.isNewRegion) {
          playStampFanfare(mutedRef.current);
          showToast(
            `Digital Stamp Awarded: ${realm.stampTitle} (+${res.xpEarned} XP)`,
          );
        }
        return res.updatedPassport;
      });
    },
    [showToast],
  );

  // Global keyboard controls for Title, Playing, and Paused states + Focus-Loss Hygiene
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (mapOverlayOpenRef.current) return;

      if (screenStateRef.current === 'title') {
        if (!isTyping && !passportOpen && (e.code === 'Enter' || e.code === 'Space')) {
          e.preventDefault();
          startExpeditionWithRealm();
        }
        return;
      }

      if (screenStateRef.current === 'paused') {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          document.body.dataset.state = 'playing';
          setScreenState('playing');
        }
        return;
      }

      if (screenStateRef.current !== 'playing' || isTyping) return;

      const mapped = mapKeyboardEventToAction(e.code, arrowModeRef.current);
      if (!mapped) return;

      e.preventDefault();
      if (e.repeat && mapped.kind !== 'move') return;

      if (mapped.kind === 'move') {
        if (!e.repeat) {
          handleVirtualKeyDown(mapped.genieKey);
        }
      } else if (mapped.kind === 'discover') {
        handleTriggerDiscovery(mapped.slotIndex);
      } else if (mapped.kind === 'pause') {
        releaseAllHeldKeys();
        document.body.dataset.state = 'paused';
        setScreenState('paused');
      } else if (mapped.kind === 'mute') {
        setMuted((m) => !m);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = mapKeyboardEventToAction(e.code, arrowModeRef.current);
      if (mapped?.kind === 'move') {
        handleVirtualKeyUp(mapped.genieKey);
      }
    };

    const onFocusLoss = () => {
      releaseAllHeldKeys();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        releaseAllHeldKeys();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onFocusLoss);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onFocusLoss);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [
    handleTriggerDiscovery,
    handleVirtualKeyDown,
    handleVirtualKeyUp,
    passportOpen,
    releaseAllHeldKeys,
    startExpeditionWithRealm,
  ]);

  const handleUploadPhoto = async (file: File) => {
    setIsCompressingImage(true);
    setValidationError(null);
    try {
      const compressed = await compressImageForGenieWebRTC(file);
      setUploadedImage(compressed);
    } catch (err: unknown) {
      setValidationError(
        err instanceof Error ? err.message : 'Failed to process image file.',
      );
    } finally {
      setIsCompressingImage(false);
    }
  };

  const referenceImageUrl =
    mode === 'custom' && uploadedImage
      ? uploadedImage.previewDataUrl
      : mode === 'preset' && seedWithPresetPhoto
        ? activeRealm.imagePath
        : null;

  const progressStats = getRegionalProgressStats(passport);

  return (
    <>
      {screenState === 'title' && (
        <TitleStage
          mode={mode}
          onModeChange={(m) => {
            setMode(m);
            setValidationError(null);
          }}
          selectedRealmId={selectedRealmId}
          onSelectRealm={(id) => {
            setSelectedRealmId(id);
            const found = MOROCCAN_REALMS.find((r) => r.id === id);
            if (found) setExplorerPosition({ ...found.coordinates });
            setValidationError(null);
          }}
          customText={customText}
          onCustomTextChange={(val) => {
            setCustomText(val);
            if (validationError) setValidationError(null);
          }}
          uploadedImage={uploadedImage}
          isCompressingImage={isCompressingImage}
          onUploadPhoto={handleUploadPhoto}
          onClearUploadedPhoto={() => setUploadedImage(null)}
          seedWithPresetPhoto={seedWithPresetPhoto}
          onToggleSeedPresetPhoto={setSeedWithPresetPhoto}
          validationError={validationError}
          passport={passport}
          onOpenPassport={() => setPassportOpen(true)}
          onOpenMap={() => setMapOverlayOpen(true)}
          selectedDate={selectedDate}
          timeOfDay={timeOfDay}
          onTimeOfDayChange={setTimeOfDay}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          onStartExpedition={() => startExpeditionWithRealm()}
        />
      )}

      {screenState !== 'title' && (
        <PlayingHud
          realm={activeRealm}
          referenceImageUrl={referenceImageUrl}
          discoverySignal={discoverySignal}
          steerSignal={steerSignal}
          remainingSeconds={remainingSeconds}
          stepsWalked={stepsWalked}
          sessionXp={sessionXp}
          unlockedDiscoveries={unlockedDiscoveries}
          visitedRegionCount={progressStats.visitedRegionCount}
          totalRegionCount={MOROCCAN_REGIONS.length}
          selectedDate={selectedDate}
          timeOfDay={timeOfDay}
          onTimeOfDayChange={setTimeOfDay}
          activeKeys={activeKeys}
          arrowMode={arrowMode}
          onToggleArrowMode={() =>
            setArrowMode((m) => (m === 'simple' ? 'dual' : 'simple'))
          }
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          steerCooldownActive={steerCooldownActive}
          lastToast={lastToast}
          onStepDistance={handleStepDistance}
          onVirtualKeyDown={handleVirtualKeyDown}
          onVirtualKeyUp={handleVirtualKeyUp}
          onTriggerDiscovery={handleTriggerDiscovery}
          onCustomSteer={handleCustomSteer}
          onOpenMap={() => {
            releaseAllHeldKeys();
            setMapOverlayOpen(true);
          }}
          onPause={() => {
            releaseAllHeldKeys();
            document.body.dataset.state = 'paused';
            setScreenState('paused');
          }}
          onFinishExpedition={completeExpedition}
        />
      )}

      {screenState === 'paused' && (
        <PauseModal
          realm={activeRealm}
          onResume={() => {
            document.body.dataset.state = 'playing';
            setScreenState('playing');
          }}
          onRestart={() => {
            startExpeditionWithRealm();
          }}
          onExitToTitle={() => {
            releaseAllHeldKeys();
            document.body.dataset.state = 'title';
            setScreenState('title');
          }}
        />
      )}

      {screenState === 'gameover' && endSnapshot && (
        <ExpeditionCompleteModal
          snapshot={endSnapshot}
          passport={passport}
          onExploreAgain={() => startExpeditionWithRealm()}
          onReturnToBuilder={() => {
            document.body.dataset.state = 'title';
            setScreenState('title');
          }}
        />
      )}

      {passportOpen && screenState === 'title' && (
        <PassportModal
          passport={passport}
          onClose={() => setPassportOpen(false)}
          onSelectRealmFromPassport={(realmId) => {
            setMode('preset');
            setSelectedRealmId(realmId);
          }}
        />
      )}

      {mapOverlayOpen && (
        <MoroccoMapOverlay
          passport={passport}
          explorerPosition={explorerPosition}
          onMoveExplorer={setExplorerPosition}
          selectedRealmId={selectedRealmId}
          onSelectRealm={(id) => {
            setMode('preset');
            setSelectedRealmId(id);
          }}
          onApproachLandmark={handleApproachLandmarkOnMap}
          onLaunchRealmWorld={(realmId) => startExpeditionWithRealm(realmId)}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          timeOfDay={timeOfDay}
          onTimeOfDayChange={setTimeOfDay}
          onClose={() => setMapOverlayOpen(false)}
        />
      )}
    </>
  );
}
