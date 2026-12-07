import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Compass,
  Flag,
  Map as MapIcon,
  Pause,
  Send,
  Sparkles,
  SunMedium,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { MoroccanRealm, PhotoStepWaypoint } from '../game/destinations';
import {
  formatCountdown,
  type ArrowControlMode,
  type GenieTrainedKey,
} from '../game/explorerLogic';
import {
  buildDestinationWeatherSummary,
  getTimeOfDayPreset,
  TIME_OF_DAY_PRESETS,
  type TimeOfDayId,
} from '../game/weatherLogic';
import { buildEffectiveWaypoints } from '../engine/photosphereWorld3D';
import { StampSocketIcon } from './BrandEmblem';
import { World3DCanvas } from './World3DCanvas';

interface PlayingHudProps {
  realm: MoroccanRealm;
  referenceImageUrl: string | null;
  discoverySignal: { slotIndex: 0 | 1 | 2; nonce: number } | null;
  steerSignal: { prompt: string; nonce: number } | null;
  remainingSeconds: number;
  stepsWalked: number;
  sessionXp: number;
  unlockedDiscoveries: string[];
  visitedRegionCount: number;
  totalRegionCount: number;
  selectedDate: string;
  timeOfDay: TimeOfDayId;
  onTimeOfDayChange: (tod: TimeOfDayId) => void;
  activeKeys: Set<GenieTrainedKey>;
  arrowMode: ArrowControlMode;
  onToggleArrowMode: () => void;
  muted: boolean;
  onToggleMute: () => void;
  steerCooldownActive: boolean;
  lastToast: string | null;
  onStepDistance: (deltaSteps: number) => void;
  onVirtualKeyDown: (key: GenieTrainedKey) => void;
  onVirtualKeyUp: (key: GenieTrainedKey) => void;
  onTriggerDiscovery: (slotIndex: 0 | 1 | 2) => void;
  onCustomSteer: (prompt: string) => void;
  onOpenMap: () => void;
  onPause: () => void;
  onFinishExpedition: () => void;
}

export const PlayingHud: React.FC<PlayingHudProps> = ({
  realm,
  referenceImageUrl,
  discoverySignal,
  steerSignal,
  remainingSeconds,
  stepsWalked,
  sessionXp,
  unlockedDiscoveries,
  visitedRegionCount,
  totalRegionCount,
  selectedDate,
  timeOfDay,
  onTimeOfDayChange,
  activeKeys,
  arrowMode,
  onToggleArrowMode,
  muted,
  onToggleMute,
  steerCooldownActive,
  lastToast,
  onStepDistance,
  onVirtualKeyDown,
  onVirtualKeyUp,
  onTriggerDiscovery,
  onCustomSteer,
  onOpenMap,
  onPause,
  onFinishExpedition,
}) => {
  const [customSteerText, setCustomSteerText] = useState('');
  const [showSteerInput, setShowSteerInput] = useState(false);
  const [showSceneLore, setShowSceneLore] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [jumpToStepSignal, setJumpToStepSignal] = useState<{
    stepIndex: number;
    nonce: number;
  } | null>(null);

  const waypoints = useMemo(
    () => buildEffectiveWaypoints(realm, referenceImageUrl),
    [realm, referenceImageUrl],
  );

  useEffect(() => {
    setActiveStepIdx(0);
    setJumpToStepSignal(null);
  }, [realm.id, referenceImageUrl]);

  const currentWaypoint: PhotoStepWaypoint =
    waypoints[activeStepIdx] ?? waypoints[0];

  const hotspotWaypoints = useMemo(() => {
    const nextIdx = (activeStepIdx + 1) % waypoints.length;
    const picks: Array<{ idx: number; wp: PhotoStepWaypoint; isPrimary: boolean }> = [
      { idx: nextIdx, wp: waypoints[nextIdx], isPrimary: true },
    ];
    const undiscoveredIdx = waypoints.findIndex(
      (wp, idx) =>
        idx !== activeStepIdx &&
        idx !== nextIdx &&
        wp.discoverySlot !== undefined &&
        !unlockedDiscoveries.includes(realm.discoveries[wp.discoverySlot]?.id ?? ''),
    );
    if (undiscoveredIdx >= 0) {
      picks.push({
        idx: undiscoveredIdx,
        wp: waypoints[undiscoveredIdx],
        isPrimary: false,
      });
    }
    return picks;
  }, [activeStepIdx, realm.discoveries, unlockedDiscoveries, waypoints]);

  const jumpToWaypoint = (idx: number, wp: PhotoStepWaypoint) => {
    setJumpToStepSignal({ stepIndex: idx, nonce: Date.now() });
    if (wp.discoverySlot !== undefined && !steerCooldownActive) {
      onTriggerDiscovery(wp.discoverySlot);
    }
  };

  const todPreset = getTimeOfDayPreset(timeOfDay);
  const weather = buildDestinationWeatherSummary({
    zone: realm.climateZone,
    dateIso: selectedDate,
    timeOfDay,
  });

  const cycleTimeOfDay = () => {
    const idx = TIME_OF_DAY_PRESETS.findIndex((p) => p.id === timeOfDay);
    const next = TIME_OF_DAY_PRESETS[(idx + 1) % TIME_OF_DAY_PRESETS.length];
    onTimeOfDayChange(next.id);
  };

  const bindHoldEvents = (key: GenieTrainedKey) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      onVirtualKeyDown(key);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onVirtualKeyUp(key);
    },
    onPointerCancel: () => onVirtualKeyUp(key),
    onLostPointerCapture: () => onVirtualKeyUp(key),
  });

  const handleSteerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = customSteerText.trim();
    if (!text || steerCooldownActive) return;
    onCustomSteer(text);
    setCustomSteerText('');
    setShowSteerInput(false);
  };

  return (
    <div
      data-testid="playable-world-viewport"
      className="fixed inset-0 w-screen h-dvh bg-[#090D16] overflow-hidden select-none"
    >
      {/* Real Moroccan Photography Interactive WebGL Depth-Parallax Photosphere */}
      <World3DCanvas
        realm={realm}
        timeOfDay={timeOfDay}
        activeKeys={activeKeys}
        referenceImageUrl={referenceImageUrl}
        discoverySignal={discoverySignal}
        steerSignal={steerSignal}
        jumpToStepSignal={jumpToStepSignal}
        onStepDistance={onStepDistance}
        onWaypointChange={(idx) => setActiveStepIdx(idx)}
      />

      {/* Subtle top & bottom gradient vignette for legibility (Zero backdrop-filter) */}
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(9,13,22,0.58) 0%, rgba(9,13,22,0) 18%, rgba(9,13,22,0) 76%, rgba(9,13,22,0.72) 100%)',
        }}
      />

      {/* In-Scene Interactive Spatial Waypoint Hotspots overlaid right on the photograph */}
      <div className="fixed inset-0 z-15 pointer-events-none">
        {hotspotWaypoints.map(({ idx, wp, isPrimary }) => {
          const leftPct = Math.min(80, Math.max(20, wp.hotspotX));
          const topPct = Math.min(64, Math.max(28, wp.hotspotY));
          return (
            <button
              key={wp.id}
              type="button"
              tabIndex={-1}
              data-testid="in-scene-hotspot"
              onClick={(e) => {
                jumpToWaypoint(idx, wp);
                e.currentTarget.blur();
              }}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`pointer-events-auto absolute rounded-xl px-2.5 py-1.5 shadow-2xl border transition-transform hover:scale-105 cursor-pointer items-center gap-2 ${
                isPrimary
                  ? 'flex bg-[#090D16]/85 hover:bg-[#0F4C3A]/95 border-[#D4AF37]/85 text-amber-100'
                  : 'hidden sm:flex bg-[#090D16]/80 hover:bg-[#0F4C3A]/90 border-emerald-400/70 text-emerald-100'
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rotate-45 shrink-0 ${
                  isPrimary ? 'bg-[#D4AF37]' : 'bg-emerald-300'
                }`}
                aria-hidden="true"
              />
              <span className="text-[11px] sm:text-xs font-semibold whitespace-nowrap">
                {isPrimary ? 'Step Ahead' : 'Landmark'} · {wp.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Full-viewport HUD wrapper with pointer-events-none leaving >= 85% playfield clear */}
      <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
        {/* TOP PERIMETER ROW: Left Quest/Stamp Cluster + Right Compact Utility Controls */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col items-start gap-2 min-w-0">
            {/* Top-Left World-Matched moroccoaitour.com Brass & Slate Readout */}
            <div className="pointer-events-auto mat-hud-panel rounded-xl px-2.5 py-2 sm:px-3.5 sm:py-2.5 shadow-lg min-w-0 max-w-[138px] sm:max-w-none overflow-hidden">
            <div className="flex items-center justify-between gap-2 sm:gap-3 min-w-0">
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    cycleTimeOfDay();
                    e.currentTarget.blur();
                  }}
                  title="Click to shift Time of Day lighting"
                  className="hidden sm:inline-flex max-w-full overflow-hidden text-[10px] uppercase tracking-wider text-amber-300/95 hover:text-white font-semibold items-center gap-1 cursor-pointer"
                >
                  <SunMedium className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {weather.tempC}°C · {todPreset.label}
                  </span>
                </button>
                <div className="font-display text-xs sm:text-base font-bold leading-tight truncate">
                  {realm.name}
                </div>
              </div>

              <div className="hidden sm:block h-6 w-px bg-white/15 shrink-0" aria-hidden="true" />

              <div className="hidden sm:block text-right shrink-0">
                <div className="text-[10px] uppercase tracking-wider text-stone-300">
                  TIME
                </div>
                <div className="font-mono-num text-lg font-bold text-amber-300 leading-none mt-0.5">
                  {formatCountdown(remainingSeconds)}
                </div>
              </div>

              <div className="text-right hidden md:block shrink-0">
                <div className="text-[10px] uppercase tracking-wider text-stone-300">
                  XP
                </div>
                <div className="font-mono-num text-lg font-bold text-emerald-300 leading-none mt-0.5">
                  {Math.round(sessionXp)}
                </div>
              </div>
            </div>

            {/* 3 Code-Authored Zellige Discovery Pips + Mobile Timer + Scene Lore Toggle (Desktop+) */}
            <div className="mt-1 sm:mt-1.5 pt-1 sm:pt-1.5 border-t border-white/10 flex items-center justify-between gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1 min-w-0">
                <div
                  className="flex items-center gap-0.5 sm:gap-1 shrink-0"
                  aria-label={`Discoveries unlocked: ${unlockedDiscoveries.length} of 3`}
                >
                  {realm.discoveries.map((disc) => {
                    const unlocked = unlockedDiscoveries.includes(disc.id);
                    return (
                      <StampSocketIcon
                        key={disc.id}
                        state={unlocked ? 'unlocked' : 'empty'}
                        size={15}
                      />
                    );
                  })}
                </div>
                <span className="hidden sm:inline text-xs text-stone-200 font-mono-num whitespace-nowrap">
                  {unlockedDiscoveries.length}/3 · {Math.ceil(stepsWalked)} Steps
                </span>
              </div>

              <span className="sm:hidden font-mono-num text-[11px] font-bold text-amber-300 shrink-0">
                {formatCountdown(remainingSeconds)}
              </span>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  setShowSceneLore((v) => !v);
                  e.currentTarget.blur();
                }}
                className="hidden sm:inline-flex text-[10px] font-semibold text-amber-200 hover:text-white items-center gap-1 cursor-pointer shrink-0"
              >
                <BookOpen className="w-3 h-3" />
                <span>{showSceneLore ? 'Hide Lore' : 'Scene Lore'}</span>
              </button>
            </div>
          </div>

          {/* Active Photorealistic Viewpoint Strip (Flow-positioned cleanly below Top-Left HUD) */}
          <div
            data-testid="waypoint-strip"
            className="pointer-events-auto hidden sm:flex items-center gap-2 rounded-xl bg-[#090D16]/80 border border-[#D4AF37]/30 px-2.5 py-1.5 shadow-md max-w-xs"
          >
            <Compass className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold text-amber-100 truncate leading-tight">
                {currentWaypoint.title}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Viewpoint steps">
              {waypoints.map((wp, idx) => (
                <button
                  key={wp.id}
                  type="button"
                  tabIndex={-1}
                  aria-label={`Jump to viewpoint ${idx + 1}: ${wp.title}`}
                  onClick={(e) => {
                    jumpToWaypoint(idx, wp);
                    e.currentTarget.blur();
                  }}
                  className={`w-5 h-5 rounded-md font-mono-num text-[10px] font-bold flex items-center justify-center cursor-pointer transition-colors ${
                    idx === activeStepIdx
                      ? 'bg-[#D4AF37] text-[#090D16]'
                      : 'bg-white/10 text-stone-200 hover:bg-white/20'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>
          </div>

          {/* Top-Right Compact Utility Controls */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                onOpenMap();
                e.currentTarget.blur();
              }}
              aria-label="Open Interactive Morocco Map"
              className="min-h-[44px] px-2.5 sm:px-3 rounded-xl bg-[#0F4C3A] hover:bg-[#14332B] border border-[#D4AF37]/50 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <MapIcon className="w-4 h-4 text-[#D4AF37]" />
              <span className="hidden sm:inline">Map</span>
              <span className="font-mono-num text-amber-200">
                {visitedRegionCount}/{totalRegionCount}
              </span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                onToggleArrowMode();
                e.currentTarget.blur();
              }}
              className="hidden xl:inline-flex mat-hud-panel min-h-[44px] px-3 rounded-xl hover:border-amber-300/60 text-xs font-medium text-stone-200 items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Switch keyboard arrow behavior"
            >
              <span>
                {arrowMode === 'simple' ? 'Arrows: Walk + Turn' : 'Arrows: Camera Look'}
              </span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute audio [M]' : 'Mute audio [M]'}
              onClick={(e) => {
                onToggleMute();
                e.currentTarget.blur();
              }}
              className="mat-hud-panel min-h-[44px] min-w-[44px] rounded-xl hover:border-amber-300/60 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              {muted ? <VolumeX className="w-4 h-4 text-stone-400" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause expedition [P]"
              onClick={(e) => {
                onPause();
                e.currentTarget.blur();
              }}
              className="mat-hud-panel min-h-[44px] min-w-[44px] rounded-xl hover:border-amber-300/60 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <Pause className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Finish expedition"
              onClick={(e) => {
                onFinishExpedition();
                e.currentTarget.blur();
              }}
              className="mat-btn-primary min-h-[44px] px-2.5 sm:px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Finish</span>
            </button>
          </div>
        </div>

        {/* CENTER SCENE DESCRIPTION OVERLAY */}
        <div className="my-auto flex flex-col items-center justify-center gap-2.5 px-2">
          {showSceneLore && (
            <div className="pointer-events-auto rounded-2xl bg-[#F6F3ED] border-2 border-[#8C6A1C] text-[#1E293B] max-w-md w-full shadow-2xl overflow-hidden">
              <div className="mat-zellige-strip px-4 py-2.5 border-b border-[#DED8CA] flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F4C3A]">
                    {realm.region} · {realm.foundedEra}
                  </div>
                  <div className="font-display text-base font-bold text-[#1E293B]">
                    {realm.name}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSceneLore(false)}
                  className="text-xs font-semibold text-[#8C6A1C] cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="p-4 space-y-2 text-xs text-[#334155]">
                <p className="leading-relaxed">{realm.historicalFacts[0]}</p>
                <div className="rounded-lg bg-white border border-[#EAE5DA] px-3 py-2 flex items-center justify-between gap-2">
                  <span>
                    <strong className="text-[#0F4C3A]">Local Tip:</strong> {realm.localTip}
                  </span>
                </div>
                <div className="text-[11px] text-[#64748B]">
                  Darija: <strong className="text-[#1E293B]">{realm.darija.latin}</strong> ({realm.darija.arabic}) &mdash; &ldquo;{realm.darija.meaning}&rdquo;
                </div>
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM ERGONOMIC THUMB & KEYBOARD CONTROLS (Styled with moroccoaitour.com theme tokens) */}
        <div className="flex flex-col gap-2">
          {lastToast && (
            <div
              role="status"
              className="mat-hud-panel mx-auto rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium text-amber-100 shadow-lg hud-text-shadow text-center max-w-md"
            >
              {lastToast}
            </div>
          )}
          {showSteerInput && (
            <form
              onSubmit={handleSteerSubmit}
              className="pointer-events-auto mat-hud-panel mx-auto w-full max-w-md flex items-center gap-2 rounded-xl p-2 shadow-xl"
            >
              <label htmlFor="live-steer-input" className="sr-only">
                Steer the Moroccan 3D scene with a prompt
              </label>
              <input
                id="live-steer-input"
                type="text"
                value={customSteerText}
                onChange={(e) => setCustomSteerText(e.target.value)}
                placeholder="Shift atmosphere (e.g. twilight lanterns, oasis palm)..."
                className="flex-1 bg-transparent px-2.5 py-1.5 text-xs sm:text-sm text-white placeholder:text-stone-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={steerCooldownActive || !customSteerText.trim()}
                className="mat-btn-primary min-h-[40px] px-3.5 rounded-lg disabled:opacity-40 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Steer</span>
              </button>
            </form>
          )}

          {/* Mobile/Tablet Action Row */}
          <div className="pointer-events-auto flex lg:hidden flex-wrap items-center justify-center gap-1.5">
            {realm.discoveries.map((disc, idx) => {
              const isPrimary = idx === 0;
              const unlocked = unlockedDiscoveries.includes(disc.id);
              return (
                <button
                  key={disc.id}
                  type="button"
                  disabled={steerCooldownActive}
                  onClick={(e) => {
                    onTriggerDiscovery(idx as 0 | 1 | 2);
                    e.currentTarget.blur();
                  }}
                  className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isPrimary
                      ? 'mat-btn-primary shadow-md'
                      : 'mat-hud-panel hover:border-amber-300/60'
                  } ${steerCooldownActive ? 'opacity-60' : ''}`}
                >
                  {unlocked ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                  <span>{disc.label}</span>
                  <span className="font-mono-num text-[9px] px-1 py-0.5 rounded bg-black/35 text-amber-200">
                    {disc.keyBinding}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowSteerInput((v) => !v)}
              className="mat-hud-panel min-h-[44px] px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-amber-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              Steer
            </button>

            <button
              type="button"
              onClick={() => setShowSceneLore((v) => !v)}
              className="mat-hud-panel min-h-[44px] px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-stone-100 cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-300" />
              <span>{showSceneLore ? 'Hide Lore' : 'Lore'}</span>
            </button>
          </div>

          <div className="flex items-end justify-between gap-3">
            {/* LEFT THUMB: Walk D-Pad (WASD) */}
            <div
              role="group"
              aria-label="Movement pad"
              className="pointer-events-auto mat-hud-panel shrink-0 grid grid-cols-3 gap-1.5 p-1.5 sm:p-2 rounded-2xl"
            >
              <div />
              <button
                type="button"
                aria-label="Walk forward (W)"
                {...bindHoldEvents('key_w')}
                className={`h-[44px] w-[44px] sm:h-[46px] sm:w-[46px] rounded-xl flex flex-col items-center justify-center cursor-pointer ${
                  activeKeys.has('key_w') ? 'mat-btn-dpad-active' : 'mat-btn-dpad'
                }`}
              >
                <ArrowUp className="w-4 h-4" />
                <span className="text-[9px] font-mono-num opacity-85 leading-none">W</span>
              </button>
              <div />

              <button
                type="button"
                aria-label="Step left (A)"
                {...bindHoldEvents('key_a')}
                className={`h-[44px] w-[44px] sm:h-[46px] sm:w-[46px] rounded-xl flex flex-col items-center justify-center cursor-pointer ${
                  activeKeys.has('key_a') ? 'mat-btn-dpad-active' : 'mat-btn-dpad'
                }`}
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="text-[9px] font-mono-num opacity-85 leading-none">A</span>
              </button>

              <button
                type="button"
                aria-label="Step back (S)"
                {...bindHoldEvents('key_s')}
                className={`h-[44px] w-[44px] sm:h-[46px] sm:w-[46px] rounded-xl flex flex-col items-center justify-center cursor-pointer ${
                  activeKeys.has('key_s') ? 'mat-btn-dpad-active' : 'mat-btn-dpad'
                }`}
              >
                <ArrowDown className="w-4 h-4" />
                <span className="text-[9px] font-mono-num opacity-85 leading-none">S</span>
              </button>

              <button
                type="button"
                aria-label="Step right (D)"
                {...bindHoldEvents('key_d')}
                className={`h-[44px] w-[44px] sm:h-[46px] sm:w-[46px] rounded-xl flex flex-col items-center justify-center cursor-pointer ${
                  activeKeys.has('key_d') ? 'mat-btn-dpad-active' : 'mat-btn-dpad'
                }`}
              >
                <ArrowRight className="w-4 h-4" />
                <span className="text-[9px] font-mono-num opacity-85 leading-none">D</span>
              </button>
            </div>

            {/* DESKTOP CENTER DOCK */}
            <div className="pointer-events-auto hidden lg:flex items-center justify-center gap-2 flex-1 max-w-4xl">
              {realm.discoveries.map((disc, idx) => {
                const isPrimary = idx === 0;
                const unlocked = unlockedDiscoveries.includes(disc.id);
                return (
                  <button
                    key={disc.id}
                    type="button"
                    disabled={steerCooldownActive}
                    onClick={(e) => {
                      onTriggerDiscovery(idx as 0 | 1 | 2);
                      e.currentTarget.blur();
                    }}
                    className={`min-h-[46px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                      isPrimary
                        ? 'mat-btn-primary shadow-lg'
                        : 'mat-hud-panel hover:border-amber-300/60'
                    } ${steerCooldownActive ? 'opacity-60' : ''}`}
                  >
                    {unlocked ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                    )}
                    <span>{disc.label}</span>
                    <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-black/35 text-amber-200">
                      {disc.keyBinding}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowSteerInput((v) => !v)}
                className="mat-hud-panel min-h-[46px] px-3 py-2 rounded-xl hover:border-amber-300/60 text-xs font-semibold text-amber-200 cursor-pointer whitespace-nowrap"
              >
                Steer Scene
              </button>
            </div>

            {/* RIGHT THUMB: Camera Turn / Look Arrows */}
            <div
              role="group"
              aria-label="Camera look controls"
              className="pointer-events-auto mat-hud-panel shrink-0 grid grid-cols-3 gap-1.5 p-1.5 sm:p-2 rounded-2xl"
            >
              <div />
              <button
                type="button"
                aria-label="Look up"
                {...bindHoldEvents('arrow_up')}
                className={`h-[44px] w-[44px] sm:h-[46px] sm:w-[46px] rounded-xl flex items-center justify-center cursor-pointer ${
                  activeKeys.has('arrow_up') ? 'mat-btn-look-active' : 'mat-btn-dpad'
                }`}
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <div />

              <button
                type="button"
                aria-label="Turn left (Left Arrow)"
                {...bindHoldEvents('arrow_left')}
                className={`h-[44px] w-[44px] sm:h-[46px] sm:w-[46px] rounded-xl flex items-center justify-center cursor-pointer ${
                  activeKeys.has('arrow_left') ? 'mat-btn-look-active' : 'mat-btn-dpad'
                }`}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                aria-label="Look down"
                {...bindHoldEvents('arrow_down')}
                className={`h-[44px] w-[44px] sm:h-[46px] sm:w-[46px] rounded-xl flex items-center justify-center cursor-pointer ${
                  activeKeys.has('arrow_down') ? 'mat-btn-look-active' : 'mat-btn-dpad'
                }`}
              >
                <ArrowDown className="w-4 h-4" />
              </button>

              <button
                type="button"
                aria-label="Turn right (Right Arrow)"
                {...bindHoldEvents('arrow_right')}
                className={`h-[44px] w-[44px] sm:h-[46px] sm:w-[46px] rounded-xl flex items-center justify-center cursor-pointer ${
                  activeKeys.has('arrow_right') ? 'mat-btn-look-active' : 'mat-btn-dpad'
                }`}
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
