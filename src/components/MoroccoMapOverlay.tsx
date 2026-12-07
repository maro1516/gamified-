import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
} from '@vis.gl/react-google-maps';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  Compass,
  MapPin,
  Navigation,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MOROCCAN_REALMS,
  MOROCCAN_REGIONS,
  type MoroccanRealm,
} from '../game/destinations';
import {
  calculateDistanceKm,
  findNearestApproachLandmark,
  getRegionalProgressStats,
  moveExplorerPosition,
  projectLatLngToSvg,
  unprojectSvgToLatLng,
  type ExplorerPassportState,
  type LatLngPoint,
} from '../game/explorerLogic';
import {
  buildDestinationWeatherSummary,
  type TimeOfDayId,
} from '../game/weatherLogic';
import { StampSocketIcon } from './BrandEmblem';
import { WeatherTimelineBar } from './WeatherTimelineBar';

interface MoroccoMapOverlayProps {
  passport: ExplorerPassportState;
  explorerPosition: LatLngPoint;
  onMoveExplorer: (nextPos: LatLngPoint) => void;
  selectedRealmId: string;
  onSelectRealm: (realmId: string) => void;
  onApproachLandmark: (realm: MoroccanRealm) => void;
  onLaunchRealmWorld: (realmId: string) => void;
  selectedDate: string;
  onDateChange: (isoDate: string) => void;
  timeOfDay: TimeOfDayId;
  onTimeOfDayChange: (tod: TimeOfDayId) => void;
  onClose: () => void;
}

const MAPS_API_KEY = (
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined
)?.trim();

// Coastline & Atlas paths projected in the 420x420 Moroccan cartographic coordinate space
const MOROCCO_LAND_OUTLINE =
  'M 218,36 L 265,42 L 308,58 L 352,72 L 372,112 L 368,175 L 354,232 L 336,288 L 288,318 L 236,342 L 166,368 L 96,386 L 44,394 L 38,365 L 62,324 L 68,286 L 62,256 L 86,220 L 122,188 L 168,154 L 194,112 L 204,68 Z';

const HIGH_ATLAS_RIDGE =
  'M 96,304 Q 162,272 224,242 T 318,194';

const RIF_MOUNTAIN_RIDGE =
  'M 214,68 Q 258,76 312,86';

const SHORT_MAP_LABELS: Record<string, string> = {
  'sahara-merzouga': 'Merzouga',
  'marrakech-medina': 'Marrakech',
  'chefchaouen-blue': 'Chefchaouen',
  'essaouira-ramparts': 'Essaouira',
  'fes-riad': 'Fès',
  'ait-benhaddou': 'Aït Benhaddou',
  'rabat-oudayas': 'Rabat',
  'agadir-oufella': 'Agadir',
};

export const MoroccoMapOverlay: React.FC<MoroccoMapOverlayProps> = ({
  passport,
  explorerPosition,
  onMoveExplorer,
  selectedRealmId,
  onSelectRealm,
  onApproachLandmark,
  onLaunchRealmWorld,
  selectedDate,
  onDateChange,
  timeOfDay,
  onTimeOfDayChange,
  onClose,
}) => {
  const [mapsAuthFailed, setMapsAuthFailed] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [approachPopupRealm, setApproachPopupRealm] =
    useState<MoroccanRealm | null>(null);
  const [lastTriggeredId, setLastTriggeredId] = useState<string | null>(null);
  const [stampRewardNotice, setStampRewardNotice] = useState<{
    isNewStamp: boolean;
    isNewRegion: boolean;
  } | null>(null);

  const activeRealm = useMemo(
    () =>
      MOROCCAN_REALMS.find((r) => r.id === selectedRealmId) ?? MOROCCAN_REALMS[0],
    [selectedRealmId],
  );

  const progressStats = useMemo(
    () => getRegionalProgressStats(passport),
    [passport],
  );

  // Detect Google Maps auth failures globally if API key is present
  useEffect(() => {
    if (!MAPS_API_KEY) return;
    const prevHandler = (window as unknown as { gm_authFailure?: () => void })
      .gm_authFailure;
    (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
      setMapsAuthFailed(true);
      prevHandler?.();
    };
    return () => {
      (window as unknown as { gm_authFailure?: () => void }).gm_authFailure =
        prevHandler;
    };
  }, []);

  const triggerPopupForRealm = useCallback(
    (realm: MoroccanRealm) => {
      const hadStamp = passport.collectedStamps.includes(realm.id);
      const hadRegion = passport.visitedRegions.includes(realm.regionId);
      setStampRewardNotice({
        isNewStamp: !hadStamp,
        isNewRegion: !hadRegion,
      });
      onApproachLandmark(realm);
      setApproachPopupRealm(realm);
      setLastTriggeredId(realm.id);
      onSelectRealm(realm.id);
    },
    [onApproachLandmark, onSelectRealm, passport.collectedStamps, passport.visitedRegions],
  );

  // Proximity detector whenever explorerPosition updates
  useEffect(() => {
    const hit = findNearestApproachLandmark(explorerPosition, MOROCCAN_REALMS, 45);
    if (hit && hit.realm.id !== lastTriggeredId) {
      triggerPopupForRealm(hit.realm);
    } else if (!hit && lastTriggeredId !== null) {
      setLastTriggeredId(null);
    }
  }, [explorerPosition, lastTriggeredId, triggerPopupForRealm]);

  const handleStepDirection = useCallback(
    (dir: 'north' | 'south' | 'west' | 'east') => {
      const nextPos = moveExplorerPosition(explorerPosition, dir, 0.35);
      onMoveExplorer(nextPos);
    },
    [explorerPosition, onMoveExplorer],
  );

  // Keyboard navigation inside the map overlay (Arrows / WASD move marker, Escape closes popup or map)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        if (approachPopupRealm) {
          setApproachPopupRealm(null);
        } else {
          onClose();
        }
        return;
      }

      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        handleStepDirection('north');
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        handleStepDirection('south');
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        handleStepDirection('west');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        handleStepDirection('east');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [approachPopupRealm, handleStepDirection, onClose]);

  const handleSvgMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 420;
    const normY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 420;
    const targetLatLng = unprojectSvgToLatLng(normX, normY);
    onMoveExplorer(targetLatLng);
  };

  const navigateDirectlyToPin = (realm: MoroccanRealm) => {
    onMoveExplorer({ ...realm.coordinates });
    triggerPopupForRealm(realm);
  };

  const explorerSvg = projectLatLngToSvg(explorerPosition);
  const useRealGoogleMap = Boolean(MAPS_API_KEY) && !mapsAuthFailed;

  const popupWeather = useMemo(() => {
    if (!approachPopupRealm) return null;
    return buildDestinationWeatherSummary({
      zone: approachPopupRealm.climateZone,
      dateIso: selectedDate,
      timeOfDay,
    });
  }, [approachPopupRealm, selectedDate, timeOfDay]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="morocco-map-title"
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-6xl rounded-2xl bg-[#F6F3ED] border border-[#DED8CA] text-[#1E293B] shadow-2xl overflow-hidden my-auto max-h-[94dvh] flex flex-col">
        {/* Top Zellige Patterned Header */}
        <header className="mat-zellige-strip bg-[#FAF7F0] border-b border-[#DED8CA] px-4 py-3 sm:px-6 sm:py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0F4C3A]">
              Morocco AI Tour · Cartographic Progression
            </div>
            <h2
              id="morocco-map-title"
              className="font-display text-xl sm:text-2xl font-bold text-[#1E293B] leading-tight"
            >
              Interactive Atlas &amp; Regional Stamps
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {/* Regional Progression Counter */}
            <div className="rounded-xl bg-white border border-[#DED8CA] px-3 py-1.5 flex items-center gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#64748B]">
                  Regions
                </div>
                <div className="font-mono-num text-sm font-bold text-[#0F4C3A]">
                  {progressStats.visitedRegionCount}/{progressStats.totalRegions}
                </div>
              </div>
              <div className="h-6 w-px bg-[#E5DFD3]" aria-hidden="true" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#64748B]">
                  Stamps
                </div>
                <div className="font-mono-num text-sm font-bold text-[#8C6A1C]">
                  {progressStats.visitedLandmarkCount}/{progressStats.totalLandmarks}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Interactive Morocco Map"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-white border border-[#DED8CA] hover:border-[#8C6A1C] flex items-center justify-center text-[#1E293B] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Scrollable Map + Regional Progression Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* LEFT: Interactive Map Viewport + Explorer Controls + Landmark Approach Popup */}
            <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-[#DED8CA] bg-[#E8EEF2] min-h-[380px] sm:min-h-[460px] flex flex-col">
              {useRealGoogleMap && MAPS_API_KEY ? (
                <div className="relative flex-1 min-h-[380px] sm:min-h-[460px]">
                  <APIProvider apiKey={MAPS_API_KEY}>
                    <GoogleMap
                      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                      mapId="DEMO_MAP_ID"
                      defaultCenter={{ lat: 32.3, lng: -6.8 }}
                      defaultZoom={6}
                      gestureHandling="greedy"
                      disableDefaultUI={false}
                      style={{ width: '100%', height: '100%' }}
                      onClick={(ev) => {
                        if (ev.detail.latLng) {
                          onMoveExplorer({
                            lat: ev.detail.latLng.lat,
                            lng: ev.detail.latLng.lng,
                          });
                        }
                      }}
                    >
                      {MOROCCAN_REALMS.map((realm) => {
                        const stamped = passport.collectedStamps.includes(realm.id);
                        const selected = realm.id === selectedRealmId;
                        return (
                          <AdvancedMarker
                            key={realm.id}
                            position={realm.coordinates}
                            title={`${realm.name} (${realm.region})`}
                            onClick={() => navigateDirectlyToPin(realm)}
                          >
                            <div
                              className={`px-2 py-1 rounded-lg border text-[11px] font-bold shadow-md flex items-center gap-1 cursor-pointer ${
                                selected
                                  ? 'bg-[#8C6A1C] border-white text-white'
                                  : stamped
                                    ? 'bg-[#0F4C3A] border-amber-200 text-white'
                                    : 'bg-white border-[#8C6A1C] text-[#1E293B]'
                              }`}
                            >
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span>{realm.name.split(' ')[0]}</span>
                            </div>
                          </AdvancedMarker>
                        );
                      })}

                      <AdvancedMarker
                        position={explorerPosition}
                        title="Your Explorer Position"
                      >
                        <div className="w-6 h-6 rounded-full bg-[#1D4ED8] border-2 border-white shadow-lg flex items-center justify-center text-white">
                          <Navigation className="w-3 h-3" />
                        </div>
                      </AdvancedMarker>
                    </GoogleMap>
                  </APIProvider>
                </div>
              ) : (
                /* Interactive Cartographic SVG Atlas of Morocco */
                <div className="relative flex-1 min-h-[380px] sm:min-h-[460px] bg-[#DBE8EE] overflow-hidden flex items-center justify-center">
                  <svg
                    viewBox="0 0 420 420"
                    onClick={handleSvgMapClick}
                    role="img"
                    aria-label="Interactive Cartographic Map of Morocco showing regional landmarks"
                    style={{
                      transform: `scale(${zoomLevel})`,
                      transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                    className="w-full h-full max-h-[470px] cursor-crosshair select-none"
                  >
                    <defs>
                      <linearGradient id="moroccoLandGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#FAF7F0" />
                        <stop offset="55%" stopColor="#F3EBDA" />
                        <stop offset="100%" stopColor="#EADBC0" />
                      </linearGradient>
                      <pattern
                        id="desertDuneGrid"
                        width="16"
                        height="16"
                        patternUnits="userSpaceOnUse"
                      >
                        <path
                          d="M 0 12 Q 8 6 16 12"
                          fill="none"
                          stroke="#8C6A1C"
                          strokeOpacity="0.14"
                          strokeWidth="1"
                        />
                      </pattern>
                    </defs>

                    {/* Atlantic & Mediterranean Latitude Graticules */}
                    {[80, 160, 240, 320].map((pos) => (
                      <React.Fragment key={pos}>
                        <line
                          x1="0"
                          y1={pos}
                          x2="420"
                          y2={pos}
                          stroke="#94A3B8"
                          strokeOpacity="0.22"
                          strokeDasharray="3 4"
                        />
                        <line
                          x1={pos}
                          y1="0"
                          x2={pos}
                          y2="420"
                          stroke="#94A3B8"
                          strokeOpacity="0.22"
                          strokeDasharray="3 4"
                        />
                      </React.Fragment>
                    ))}

                    <text
                      x="38"
                      y="168"
                      fill="#0369A1"
                      fontSize="10"
                      fontWeight="600"
                      letterSpacing="2.4"
                      opacity="0.7"
                    >
                      ATLANTIC OCEAN
                    </text>
                    <text
                      x="252"
                      y="24"
                      fill="#0F4C3A"
                      fontSize="9"
                      fontWeight="600"
                      letterSpacing="1.8"
                      opacity="0.75"
                    >
                      MEDITERRANEAN SEA
                    </text>

                    {/* Morocco Mainland Silhouette */}
                    <path
                      d={MOROCCO_LAND_OUTLINE}
                      fill="url(#moroccoLandGrad)"
                      stroke="#8C6A1C"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    <path
                      d={MOROCCO_LAND_OUTLINE}
                      fill="url(#desertDuneGrid)"
                      opacity="0.65"
                    />

                    {/* Topographic Rif & High Atlas Ridges */}
                    <path
                      d={RIF_MOUNTAIN_RIDGE}
                      fill="none"
                      stroke="#0F4C3A"
                      strokeWidth="2.2"
                      strokeDasharray="4 3"
                      opacity="0.5"
                    />
                    <path
                      d={HIGH_ATLAS_RIDGE}
                      fill="none"
                      stroke="#9A3412"
                      strokeWidth="2.6"
                      strokeDasharray="5 3"
                      opacity="0.5"
                    />
                    <text
                      x="208"
                      y="246"
                      fill="#9A3412"
                      fontSize="8"
                      fontWeight="700"
                      letterSpacing="1.4"
                      transform="rotate(-24 208 246)"
                      opacity="0.7"
                    >
                      HIGH ATLAS
                    </text>

                    {/* Route Lines Connecting Moroccan Highlights */}
                    <polyline
                      points={MOROCCAN_REALMS.map((r) => {
                        const p = projectLatLngToSvg(r.coordinates);
                        return `${p.x},${p.y}`;
                      }).join(' ')}
                      fill="none"
                      stroke="#8C6A1C"
                      strokeOpacity="0.32"
                      strokeWidth="1.4"
                      strokeDasharray="3 3"
                    />

                    {/* Proximity Radar Ring Around Explorer */}
                    <circle
                      cx={explorerSvg.x}
                      cy={explorerSvg.y}
                      r={24}
                      fill="rgba(140, 106, 28, 0.14)"
                      stroke="#8C6A1C"
                      strokeOpacity="0.55"
                      strokeDasharray="3 2"
                    />

                    {/* 8 Landmark Pins */}
                    {MOROCCAN_REALMS.map((realm) => {
                      const pt = projectLatLngToSvg(realm.coordinates);
                      const stamped = passport.collectedStamps.includes(realm.id);
                      const selected = realm.id === selectedRealmId;
                      const pinLabel = SHORT_MAP_LABELS[realm.id] ?? realm.name.split(' ')[0];
                      return (
                        <g
                          key={realm.id}
                          transform={`translate(${pt.x}, ${pt.y})`}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            navigateDirectlyToPin(realm);
                          }}
                          className="cursor-pointer"
                          role="button"
                          tabIndex={0}
                          aria-label={`Navigate to ${realm.name} in ${realm.region}`}
                          onKeyDown={(ev) => {
                            if (ev.key === 'Enter' || ev.key === ' ') {
                              ev.preventDefault();
                              navigateDirectlyToPin(realm);
                            }
                          }}
                        >
                          <circle
                            r={selected ? 11 : 8.5}
                            fill={
                              stamped
                                ? '#0F4C3A'
                                : selected
                                  ? '#8C6A1C'
                                  : '#FFFFFF'
                            }
                            stroke={selected ? '#FACC15' : '#8C6A1C'}
                            strokeWidth={selected ? 2.4 : 1.8}
                          />
                          <circle
                            r={3}
                            fill={stamped || selected ? '#FDE68A' : '#8C6A1C'}
                          />
                          <rect
                            x={12}
                            y={-10}
                            width={Math.max(46, pinLabel.length * 6.2 + 14)}
                            height={18}
                            rx={5}
                            fill={selected ? '#0F172A' : 'rgba(255,255,255,0.94)'}
                            stroke={selected ? '#D4AF37' : '#DED8CA'}
                            strokeWidth="1"
                          />
                          <text
                            x={19}
                            y={2.5}
                            fontSize="9.5"
                            fontWeight="700"
                            fill={selected ? '#FEF08A' : '#1E293B'}
                          >
                            {pinLabel}
                          </text>
                        </g>
                      );
                    })}

                    {/* Controllable Explorer Marker */}
                    <g transform={`translate(${explorerSvg.x}, ${explorerSvg.y})`}>
                      <circle
                        r="7"
                        fill="#1D4ED8"
                        stroke="#FFFFFF"
                        strokeWidth="2.2"
                      />
                      <polygon points="0,-12 4,-5 -4,-5" fill="#1D4ED8" />
                    </g>
                  </svg>

                  {/* Zoom Controls (Top Right of Map) */}
                  <div className="absolute top-3 right-3 flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setZoomLevel((z) => Math.min(1.65, Number((z + 0.2).toFixed(2))))
                      }
                      aria-label="Zoom in map"
                      className="min-h-[38px] min-w-[38px] rounded-lg bg-white/95 border border-[#DED8CA] hover:border-[#8C6A1C] flex items-center justify-center text-[#1E293B] shadow-xs cursor-pointer"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setZoomLevel((z) => Math.max(0.9, Number((z - 0.2).toFixed(2))))
                      }
                      aria-label="Zoom out map"
                      className="min-h-[38px] min-w-[38px] rounded-lg bg-white/95 border border-[#DED8CA] hover:border-[#8C6A1C] flex items-center justify-center text-[#1E293B] shadow-xs cursor-pointer"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom Explorer Compass Controls Overlay Bar */}
              <div className="bg-[#0F172A] text-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#D4AF37]/30">
                <div className="text-xs">
                  <div className="font-semibold text-amber-200 flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" />
                    <span>
                      Explorer Marker ({explorerPosition.lat.toFixed(2)}°N,{' '}
                      {Math.abs(explorerPosition.lng).toFixed(2)}°W)
                    </span>
                  </div>
                  <div className="text-[11px] text-stone-300">
                    Click any pin or use Arrows / D-Pad to travel within 45 km &amp; unlock historical stamps.
                  </div>
                </div>

                {/* Compact Cardinal Travel Pad */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Move West on map"
                    onClick={() => handleStepDirection('west')}
                    className="mat-btn-dpad h-9 w-9 rounded-lg flex items-center justify-center cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move North on map"
                    onClick={() => handleStepDirection('north')}
                    className="mat-btn-dpad h-9 w-9 rounded-lg flex items-center justify-center cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move South on map"
                    onClick={() => handleStepDirection('south')}
                    className="mat-btn-dpad h-9 w-9 rounded-lg flex items-center justify-center cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move East on map"
                    onClick={() => handleStepDirection('east')}
                    className="mat-btn-dpad h-9 w-9 rounded-lg flex items-center justify-center cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* LANDMARK APPROACH POPUP: Authentic Historical Facts + Digital Stamp Award */}
              {approachPopupRealm && (
                <div
                  role="region"
                  aria-label={`Landmark Discovered: ${approachPopupRealm.name}`}
                  className="absolute inset-3 sm:inset-5 z-30 rounded-2xl bg-[#FAF7F0] border-2 border-[#8C6A1C] shadow-2xl flex flex-col overflow-hidden"
                >
                  <div className="mat-zellige-strip px-4 py-3 border-b border-[#DED8CA] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <StampSocketIcon state="unlocked" size={28} />
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C3A] truncate">
                          {stampRewardNotice?.isNewStamp
                            ? 'Digital Stamp Awarded · +100 XP'
                            : 'Landmark Stamp Verified'}
                          {stampRewardNotice?.isNewRegion
                            ? ' · New Region +60 XP!'
                            : ''}
                        </div>
                        <h3 className="font-display text-lg sm:text-xl font-bold text-[#1E293B] truncate">
                          {approachPopupRealm.name}
                        </h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setApproachPopupRealm(null)}
                      aria-label="Close landmark facts popup"
                      className="min-h-[38px] min-w-[38px] rounded-lg bg-white border border-[#DED8CA] hover:border-[#8C6A1C] flex items-center justify-center text-[#1E293B] cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-4 overflow-y-auto space-y-3 flex-1">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                      <img
                        src={approachPopupRealm.imagePath}
                        alt={approachPopupRealm.name}
                        className="sm:col-span-5 w-full h-28 sm:h-32 object-cover rounded-xl border border-[#DED8CA]"
                      />
                      <div className="sm:col-span-7 space-y-1.5">
                        <div className="text-xs font-semibold text-[#8C6A1C]">
                          {approachPopupRealm.region} · {approachPopupRealm.foundedEra}
                        </div>
                        <div className="rounded-lg bg-white border border-[#EAE5DA] px-3 py-2 text-xs">
                          <span className="font-semibold text-[#0F4C3A]">
                            Stamp: {approachPopupRealm.stampTitle}
                          </span>{' '}
                          <span className="font-mono-num text-[#64748B]">
                            ({approachPopupRealm.stampBadgeCode})
                          </span>
                          <div className="text-[#64748B] mt-0.5">
                            Darija: <strong className="text-[#1E293B]">{approachPopupRealm.darija.latin}</strong>{' '}
                            ({approachPopupRealm.darija.meaning})
                          </div>
                        </div>
                        {popupWeather && (
                          <div className="text-xs text-[#475569]">
                            Selected moment: <strong className="font-mono-num text-[#1E293B]">{popupWeather.tempC}°C</strong>{' '}
                            ({popupWeather.condition}) · Best months:{' '}
                            <strong className="text-[#0F4C3A]">{approachPopupRealm.bestMonths}</strong>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Authentic Historical Facts List */}
                    <div className="rounded-xl bg-white border border-[#E5DFD3] p-3.5 space-y-2">
                      <div className="text-xs font-bold uppercase tracking-wider text-[#0F4C3A] flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-[#8C6A1C]" />
                        <span>Authentic Moroccan History</span>
                      </div>
                      <ul className="space-y-1.5 text-xs text-[#334155] leading-relaxed list-disc pl-4">
                        {approachPopupRealm.historicalFacts.map((fact, idx) => (
                          <li key={idx}>{fact}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="px-4 py-3 bg-white border-t border-[#DED8CA] flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setApproachPopupRealm(null)}
                      className="min-h-[42px] px-4 py-2 rounded-xl border border-[#DED8CA] text-xs font-semibold text-[#475569] hover:text-[#1E293B] cursor-pointer"
                    >
                      Keep Exploring Map
                    </button>
                    <button
                      type="button"
                      onClick={() => onLaunchRealmWorld(approachPopupRealm.id)}
                      className="mat-btn-primary min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Step Inside {approachPopupRealm.name}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT: Regional Progression Tracker & Destination Directory */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-4">
              {/* Morocco Regions Tracker Card */}
              <div className="mat-card-surface rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#1E293B] flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[#8C6A1C]" />
                    <span>Visited Moroccan Regions</span>
                  </h3>
                  <span className="font-mono-num text-xs font-bold text-[#0F4C3A]">
                    {progressStats.completionPercent}% Complete
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="h-2.5 w-full rounded-full bg-[#EFECE4] overflow-hidden border border-[#DED8CA]">
                  <div
                    className="h-full bg-[#0F4C3A] transition-all duration-300"
                    style={{ width: `${progressStats.completionPercent}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MOROCCAN_REGIONS.map((region) => {
                    const visited = passport.visitedRegions.includes(region.id);
                    const regionRealms = MOROCCAN_REALMS.filter(
                      (r) => r.regionId === region.id,
                    );
                    const stampedInRegion = regionRealms.filter((r) =>
                      passport.collectedStamps.includes(r.id),
                    ).length;

                    return (
                      <button
                        key={region.id}
                        type="button"
                        onClick={() => {
                          if (regionRealms[0]) {
                            navigateDirectlyToPin(regionRealms[0]);
                          }
                        }}
                        className={`text-left rounded-xl border px-3 py-2 transition-colors cursor-pointer ${
                          visited
                            ? 'bg-[#FAF7F0] border-[#0F4C3A]'
                            : 'bg-white border-[#EAE5DA] hover:border-[#8C6A1C]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-[#1E293B] truncate">
                            {region.name}
                          </span>
                          <span
                            className={`font-mono-num text-[10px] font-bold shrink-0 ${
                              visited ? 'text-[#0F4C3A]' : 'text-[#64748B]'
                            }`}
                          >
                            {stampedInRegion}/{regionRealms.length}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#64748B] truncate mt-0.5">
                          {region.tagline}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Landmark Pin Quick-Jump List with Distance Readout */}
              <div className="mat-card-surface rounded-2xl p-4 space-y-2 flex-1">
                <div className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Landmarks on Map (Click to Travel &amp; Stamp)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 max-h-[210px] overflow-y-auto pr-1">
                  {MOROCCAN_REALMS.map((realm) => {
                    const distKm = Math.round(
                      calculateDistanceKm(explorerPosition, realm.coordinates),
                    );
                    const stamped = passport.collectedStamps.includes(realm.id);
                    const selected = realm.id === selectedRealmId;
                    return (
                      <button
                        key={realm.id}
                        type="button"
                        onClick={() => navigateDirectlyToPin(realm)}
                        className={`w-full text-left px-3 py-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#FAF7F0] border-[#8C6A1C]'
                            : 'bg-white border-[#EAE5DA] hover:border-[#8C6A1C]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <StampSocketIcon
                            state={stamped ? 'unlocked' : 'empty'}
                            size={20}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#1E293B] truncate">
                              {realm.name}
                            </div>
                            <div className="text-[10px] text-[#64748B] truncate">
                              {realm.region}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono-num text-[11px] text-[#8C6A1C] shrink-0">
                          {distKm} km
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Time-of-Day, Date & Weather Forecast Strip for Selected Landmark */}
          <WeatherTimelineBar
            realm={activeRealm}
            selectedDate={selectedDate}
            onDateChange={onDateChange}
            timeOfDay={timeOfDay}
            onTimeOfDayChange={onTimeOfDayChange}
          />
        </div>
      </div>
    </div>
  );
};
