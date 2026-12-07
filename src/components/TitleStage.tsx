import React, { useRef, useState } from 'react';
import {
  Award,
  Camera,
  CloudSun,
  Compass,
  ExternalLink,
  Map as MapIcon,
  MapPin,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  MOROCCAN_REALMS,
  MOROCCAN_REGIONS,
  type MoroccanRealm,
} from '../game/destinations';
import {
  getExplorerRank,
  getRegionalProgressStats,
  type ExplorerPassportState,
} from '../game/explorerLogic';
import {
  buildDestinationWeatherSummary,
  getTimeOfDayPreset,
  TIME_OF_DAY_PRESETS,
  type TimeOfDayId,
} from '../game/weatherLogic';
import type { CompressedReferenceImage } from '../utils/imageCompressor';
import { BrandEmblem, StampSocketIcon } from './BrandEmblem';

interface TitleStageProps {
  mode: 'preset' | 'custom';
  onModeChange: (mode: 'preset' | 'custom') => void;
  selectedRealmId: string;
  onSelectRealm: (id: string) => void;
  customText: string;
  onCustomTextChange: (val: string) => void;
  uploadedImage: CompressedReferenceImage | null;
  isCompressingImage: boolean;
  onUploadPhoto: (file: File) => void;
  onClearUploadedPhoto: () => void;
  seedWithPresetPhoto: boolean;
  onToggleSeedPresetPhoto: (checked: boolean) => void;
  validationError: string | null;
  passport: ExplorerPassportState;
  onOpenPassport: () => void;
  onOpenMap: () => void;
  selectedDate: string;
  timeOfDay: TimeOfDayId;
  onTimeOfDayChange: (tod: TimeOfDayId) => void;
  muted: boolean;
  onToggleMute: () => void;
  onStartExpedition: () => void;
}

const CUSTOM_INSPIRATIONS = [
  'Ait Benhaddou earthen kasbah bridge over the Ounila river at sunrise',
  'Blue-tiled courtyard fountain inside Bahia Palace in Marrakech',
  'Cedar forest trail in Ifrane with dappled Middle Atlas morning light',
];

export const TitleStage: React.FC<TitleStageProps> = ({
  mode,
  onModeChange,
  selectedRealmId,
  onSelectRealm,
  customText,
  onCustomTextChange,
  uploadedImage,
  isCompressingImage,
  onUploadPhoto,
  onClearUploadedPhoto,
  seedWithPresetPhoto,
  onToggleSeedPresetPhoto,
  validationError,
  passport,
  onOpenPassport,
  onOpenMap,
  selectedDate,
  timeOfDay,
  onTimeOfDayChange,
  muted,
  onToggleMute,
  onStartExpedition,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activeRealm: MoroccanRealm =
    MOROCCAN_REALMS.find((r) => r.id === selectedRealmId) ?? MOROCCAN_REALMS[0];

  const rankInfo = getExplorerRank(passport.xp);
  const regionProgress = getRegionalProgressStats(passport);
  const todPreset = getTimeOfDayPreset(timeOfDay);
  const weatherSummary = buildDestinationWeatherSummary({
    zone: activeRealm.climateZone,
    dateIso: selectedDate,
    timeOfDay,
  });

  const heroImageSrc =
    mode === 'custom' && uploadedImage
      ? uploadedImage.previewDataUrl
      : activeRealm.imagePath;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadPhoto(file);
    }
    e.target.value = '';
  };

  return (
    <main className="min-h-dvh w-full bg-zellige-linen text-[#1E293B] flex flex-col justify-between px-4 py-4 sm:px-6 lg:px-10 lg:py-6">
      {/* Top Game Stage Utility Bar */}
      <div className="w-full max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 mb-4">
        <BrandEmblem variant="light" />

        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={onOpenMap}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0F4C3A] hover:bg-[#14332B] text-white text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
          >
            <MapIcon className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
            <span>Morocco Map</span>
            <span className="font-mono-num text-amber-200">
              {regionProgress.visitedRegionCount}/{MOROCCAN_REGIONS.length} Regions
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenPassport}
            className="mat-card-surface min-h-[44px] px-3.5 py-2 rounded-xl hover:border-[#8C6A1C] text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Award className="w-4 h-4 text-[#8C6A1C]" aria-hidden="true" />
            <span>Passport</span>
            <span className="font-mono-num text-[#8C6A1C]">
              {passport.collectedStamps.length}/{MOROCCAN_REALMS.length}
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              onToggleMute();
              e.currentTarget.blur();
            }}
            aria-label={muted ? 'Unmute explorer audio' : 'Mute explorer audio'}
            className="mat-card-surface min-h-[44px] min-w-[44px] rounded-xl hover:border-[#8C6A1C] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-slate-500" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#0F4C3A]" />
            )}
          </button>
        </div>
      </div>

      {/* Main 2-Column Balanced Game Stage */}
      <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch my-auto">
        {/* Left Focal Stage: Key-Art Moroccan Backdrop with Time-of-Day Atmosphere */}
        <section
          aria-label="Selected Moroccan world preview"
          className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-[#DED8CA] bg-[#141E2B] min-h-[360px] sm:min-h-[460px] lg:min-h-[580px] flex flex-col justify-between"
        >
          {!failedImages[heroImageSrc] ? (
            <img
              src={heroImageSrc}
              alt={
                mode === 'custom' && uploadedImage
                  ? 'Uploaded Moroccan scene reference'
                  : `${activeRealm.name}, ${activeRealm.region}`
              }
              referrerPolicy="no-referrer"
              onError={() =>
                setFailedImages((prev) => ({ ...prev, [heroImageSrc]: true }))
              }
              className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300"
            />
          ) : (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
              style={{
                background:
                  'linear-gradient(135deg, #1E293B 0%, #0F4C3A 55%, #8C6A1C 100%)',
              }}
            >
              <Compass className="w-12 h-12 text-amber-200 mb-3" />
              <p className="font-display text-2xl text-white">
                {activeRealm.name}
              </p>
            </div>
          )}

          {/* Selected Time-of-Day Atmospheric Tint */}
          <div
            className="absolute inset-0 pointer-events-none transition-all duration-300"
            style={{ background: todPreset.overlayGradient }}
          />

          {/* Measured contrast scrim ensuring >= 4.5:1 legibility */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(10,15,26,0.58) 0%, rgba(10,15,26,0.16) 38%, rgba(10,15,26,0.88) 100%)',
            }}
          />

          {/* Upper calm negative-space region & live climate readout */}
          <div className="relative z-10 p-5 sm:p-7 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-stone-200">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
              <span>
                {mode === 'custom'
                  ? 'Custom Playable Scene'
                  : `${activeRealm.region} · ${activeRealm.category}`}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onOpenMap}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A]/80 border border-[#D4AF37]/45 px-2.5 py-1 text-xs font-semibold text-amber-200 hover:border-amber-200 cursor-pointer"
              >
                <CloudSun className="w-3.5 h-3.5 text-amber-300" />
                <span className="font-mono-num">
                  {weatherSummary.tempC}°C · {todPreset.label}
                </span>
              </button>
              <span className="font-mono-num text-amber-200 hidden sm:inline">
                {rankInfo.title} · {passport.xp} XP
              </span>
            </div>
          </div>

          {/* Lower Hero Headline, Time-of-Day Quick Scrubber & Scene Switcher */}
          <div className="relative z-10 p-5 sm:p-7 mt-auto">
            <h1
              className="font-display text-white font-bold tracking-tight leading-[1.12] max-w-xl"
              style={{
                fontSize: 'clamp(1.8rem, 3.1vw, 2.9rem)',
                textWrap: 'balance',
              }}
            >
              {mode === 'custom'
                ? customText.trim()
                  ? customText.trim()
                  : uploadedImage
                    ? 'Step inside your Moroccan photo'
                    : 'Step inside any Moroccan scene'
                : `Walk ${activeRealm.name}, from medina to dunes`}
            </h1>

            <p className="mt-2 text-sm sm:text-base text-stone-200 max-w-xl leading-relaxed">
              {mode === 'custom'
                ? 'Explore a free local 3D Moroccan world crafted from your prompt or travel photo using arrow keys, spacebar, mouse drag, or touch.'
                : `${activeRealm.localTip} Best moment: ${weatherSummary.bestMoment.bestHoursWindow}.`}
            </p>

            {/* Quick Time-of-Day Bar right on Stage */}
            <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
              {TIME_OF_DAY_PRESETS.map((preset) => {
                const active = preset.id === timeOfDay;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onTimeOfDayChange(preset.id)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#0F4C3A] border-emerald-300/70 text-white'
                        : 'bg-[#0F172A]/75 border-white/20 text-stone-200 hover:border-amber-300/60'
                    }`}
                  >
                    {preset.label} ({preset.clockText})
                  </button>
                );
              })}
              <button
                type="button"
                onClick={onOpenMap}
                className="min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#8C6A1C]/90 hover:bg-[#8C6A1C] border border-amber-200/50 text-white cursor-pointer whitespace-nowrap"
              >
                Dates &amp; 7-Day Forecast
              </button>
            </div>

            {/* Quick Destination Pills */}
            {mode === 'preset' && (
              <div
                role="group"
                aria-label="Featured Moroccan destinations"
                className="mt-4 flex flex-wrap items-center gap-2"
              >
                {MOROCCAN_REALMS.map((realm) => {
                  const selected = realm.id === activeRealm.id;
                  const hasStamp = passport.collectedStamps.includes(realm.id);
                  return (
                    <button
                      key={realm.id}
                      type="button"
                      onClick={() => onSelectRealm(realm.id)}
                      aria-pressed={selected}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                        selected
                          ? 'bg-[#8C6A1C] text-white shadow-sm'
                          : 'bg-black/55 text-stone-200 hover:bg-black/75 border border-white/20'
                      }`}
                    >
                      {hasStamp && <StampSocketIcon state="unlocked" size={14} />}
                      <span>{realm.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right Interactive World Builder Card */}
        <section
          aria-label="World setup controls"
          className="mat-card-surface lg:col-span-5 rounded-2xl p-5 sm:p-7 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1E293B]">
                Where shall we wander?
              </h2>
              <a
                href="https://moroccoaitour.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-[#0F4C3A] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>moroccoaitour.com</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>

            {/* Interactive Mode Tabs */}
            <div
              role="tablist"
              aria-label="World creation mode"
              className="grid grid-cols-2 gap-1.5 p-1.5 rounded-xl bg-[#F6F3ED] border border-[#E5DFD3] mb-4"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'preset'}
                onClick={() => onModeChange('preset')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'preset'
                    ? 'bg-[#8C6A1C] text-white shadow-xs'
                    : 'text-[#475569] hover:text-[#1E293B]'
                }`}
              >
                8 Regions &amp; Highlights
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'custom'}
                onClick={() => onModeChange('custom')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'custom'
                    ? 'bg-[#8C6A1C] text-white shadow-xs'
                    : 'text-[#475569] hover:text-[#1E293B]'
                }`}
              >
                Describe or Upload Photo
              </button>
            </div>

            {mode === 'preset' ? (
              <div>
                <div className="space-y-2 max-h-[288px] overflow-y-auto pr-1">
                  {MOROCCAN_REALMS.map((realm) => {
                    const isSelected = realm.id === activeRealm.id;
                    const stamped = passport.collectedStamps.includes(realm.id);
                    return (
                      <button
                        key={realm.id}
                        type="button"
                        onClick={() => onSelectRealm(realm.id)}
                        className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer min-h-[56px] ${
                          isSelected
                            ? 'bg-[#FAF7F0] border-[#8C6A1C]'
                            : 'bg-white border-[#EAE5DA] hover:bg-[#FAF8F4]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-[#1E293B] truncate">
                            {realm.name}
                          </div>
                          <div className="text-xs text-[#64748B] mt-0.5 truncate">
                            {realm.region} · Darija: {realm.darija.latin}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <StampSocketIcon
                            state={stamped ? 'unlocked' : 'empty'}
                            size={22}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                <label className="mt-3 pt-2 flex items-center gap-2.5 text-xs text-[#475569] cursor-pointer select-none min-h-[40px]">
                  <input
                    type="checkbox"
                    checked={seedWithPresetPhoto}
                    onChange={(e) => onToggleSeedPresetPhoto(e.target.checked)}
                    className="w-4 h-4 accent-[#8C6A1C] rounded cursor-pointer"
                  />
                  <span>
                    Display this destination&apos;s 16:9 photo as a 3D gallery portal inside the scene
                  </span>
                </label>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="custom-scene-input"
                    className="block text-xs font-semibold text-[#334155] mb-1.5"
                  >
                    Describe your Moroccan scene
                  </label>
                  <textarea
                    id="custom-scene-input"
                    rows={3}
                    value={customText}
                    onChange={(e) => onCustomTextChange(e.target.value)}
                    placeholder="e.g., Walking down a sunlit terracotta alleyway in Marrakech with brass lanterns and woven rugs..."
                    className="w-full rounded-xl border border-[#D8D1C2] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:border-[#8C6A1C]"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {CUSTOM_INSPIRATIONS.map((idea, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => onCustomTextChange(idea)}
                        className="text-xs text-[#0F4C3A] hover:text-[#8C6A1C] underline underline-offset-2 text-left cursor-pointer py-1"
                      >
                        Sample {index + 1}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Photo Upload Zone */}
                <div>
                  <span className="block text-xs font-semibold text-[#334155] mb-1.5">
                    Or upload a travel photo (phone camera or gallery)
                  </span>
                  <input
                    ref={fileInputRef}
                    id="scene-photo-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="sr-only"
                  />

                  {!uploadedImage ? (
                    <button
                      type="button"
                      disabled={isCompressingImage}
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full min-h-[64px] rounded-xl border border-dashed border-[#C5B99F] bg-[#FAF7F0] hover:border-[#8C6A1C] px-4 py-3 flex items-center justify-center gap-2.5 text-sm font-medium text-[#1E293B] transition-colors cursor-pointer"
                    >
                      {isCompressingImage ? (
                        <span>Preparing 16:9 gallery frame...</span>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 text-[#8C6A1C]" aria-hidden="true" />
                          <span>Upload Photo to Step Inside</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <div className="rounded-xl border border-[#DED8CA] bg-[#FAF7F0] p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={uploadedImage.previewDataUrl}
                          alt="Compressed 16:9 scene reference"
                          className="w-16 h-9 rounded-md object-cover border border-[#DED8CA] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#1E293B] flex items-center gap-1.5">
                            <Camera className="w-3.5 h-3.5 text-[#0F4C3A]" />
                            <span>16:9 Gallery Portal Ready</span>
                          </div>
                          <div className="text-[11px] font-mono-num text-[#64748B]">
                            {uploadedImage.width}x{uploadedImage.height} ·{' '}
                            {Math.max(1, Math.round(uploadedImage.rawByteLength / 1024))} KB JPEG
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onClearUploadedPhoto}
                        aria-label="Remove uploaded photo"
                        className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-stone-200/70 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {validationError && (
              <div
                role="alert"
                className="mt-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {validationError}
              </div>
            )}
          </div>

          {/* Primary Start Action + Atlas Shortcut */}
          <div className="mt-5 pt-4 border-t border-[#ECE7DC] space-y-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onStartExpedition}
              className="mat-btn-primary w-full min-h-[52px] px-6 py-3 rounded-xl font-semibold text-base flex items-center justify-center gap-2.5 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Start Playable World</span>
            </button>
            <p className="text-center text-xs text-[#64748B]">
              Free local 3D WebGL Moroccan world · Instant start · No API key required
            </p>
          </div>
        </section>
      </div>

      {/* Single Flat Borderless Control Hint in Bottom Safe Margin */}
      <div className="w-full max-w-7xl mx-auto mt-4 pt-2 text-center text-xs text-[#64748B]">
        Arrow Keys or WASD Walk · Space Discover Landmark · E &amp; Q Shift Scene · Esc Pause
      </div>
    </main>
  );
};
