import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  CloudSun,
  Compass,
  Droplets,
  Moon,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Wind,
} from 'lucide-react';
import type { MoroccanRealm } from '../game/destinations';
import {
  buildDestinationWeatherSummary,
  formatIsoDateLocal,
  getShortDayLabel,
  TIME_OF_DAY_PRESETS,
  type TimeOfDayId,
} from '../game/weatherLogic';

interface WeatherTimelineBarProps {
  realm: MoroccanRealm;
  selectedDate: string;
  onDateChange: (isoDate: string) => void;
  timeOfDay: TimeOfDayId;
  onTimeOfDayChange: (tod: TimeOfDayId) => void;
  compact?: boolean;
}

type RawApiCache = Record<string, unknown>;
const weatherApiCache: RawApiCache = {};

function renderTimeIcon(id: TimeOfDayId, active: boolean) {
  const cls = `w-3.5 h-3.5 shrink-0 ${active ? 'text-white' : 'text-[#8C6A1C]'}`;
  switch (id) {
    case 'dawn':
      return <Sunrise className={cls} aria-hidden="true" />;
    case 'morning':
      return <CloudSun className={cls} aria-hidden="true" />;
    case 'midday':
      return <Sun className={cls} aria-hidden="true" />;
    case 'golden':
      return <Sunset className={cls} aria-hidden="true" />;
    case 'night':
      return <Moon className={cls} aria-hidden="true" />;
  }
}

export const WeatherTimelineBar: React.FC<WeatherTimelineBarProps> = ({
  realm,
  selectedDate,
  onDateChange,
  timeOfDay,
  onTimeOfDayChange,
  compact = false,
}) => {
  const [liveData, setLiveData] = useState<unknown>(
    weatherApiCache[realm.id] ?? null,
  );
  const [forecastTab, setForecastTab] = useState<'hourly' | 'daily'>('hourly');

  useEffect(() => {
    let cancelled = false;
    const cached = weatherApiCache[realm.id];
    if (cached) {
      setLiveData(cached);
      return;
    }

    fetch(
      `/api/weather?lat=${realm.coordinates.lat}&lng=${realm.coordinates.lng}`,
    )
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) {
          weatherApiCache[realm.id] = data;
          setLiveData(data);
        }
      })
      .catch(() => {
        // Seasonal fallback handles offline / unconfigured keys gracefully
      });

    return () => {
      cancelled = true;
    };
  }, [realm.id, realm.coordinates.lat, realm.coordinates.lng]);

  const summary = buildDestinationWeatherSummary({
    zone: realm.climateZone,
    dateIso: selectedDate,
    timeOfDay,
    liveApiData: liveData as Parameters<
      typeof buildDestinationWeatherSummary
    >[0]['liveApiData'],
  });

  const todayIso = formatIsoDateLocal(new Date());
  const seasonalQuickPicks = [
    { label: 'Today', iso: todayIso },
    { label: 'Spring Ideal', iso: '2026-04-15' },
    { label: 'Summer', iso: '2026-07-18' },
    { label: 'Autumn Peak', iso: '2026-10-12' },
  ];

  const badgeColors: Record<typeof summary.bestMoment.badge, string> = {
    Optimal: 'bg-[#0F4C3A] text-white border-[#0F4C3A]',
    Favorable: 'bg-[#8C6A1C] text-white border-[#8C6A1C]',
    'Warm Midday': 'bg-[#9A3412] text-white border-[#9A3412]',
    Breezy: 'bg-[#1D4ED8] text-white border-[#1D4ED8]',
  };

  return (
    <section
      aria-label="Time of day, travel dates, and weather forecast"
      className="mat-card-surface rounded-2xl p-4 sm:p-5 space-y-4"
    >
      {/* Top Row: Selected Condition + Best Moment Rating */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F4C3A]">
            <Compass className="w-3.5 h-3.5 text-[#8C6A1C]" aria-hidden="true" />
            <span>
              {realm.name} Climate · {getShortDayLabel(selectedDate)}
            </span>
            <span className="text-[11px] font-normal text-[#64748B]">
              ({summary.source === 'google-weather-api' ? 'Google Weather API' : 'Moroccan Climate Guide'})
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
            <span className="font-mono-num text-2xl sm:text-3xl font-bold text-[#1E293B]">
              {summary.tempC}°C
            </span>
            <span className="text-sm font-semibold text-[#1E293B]">
              {summary.condition}
            </span>
            <div className="flex items-center gap-3 text-xs text-[#64748B] font-mono-num">
              <span className="inline-flex items-center gap-1">
                <Wind className="w-3.5 h-3.5 text-[#8C6A1C]" />
                {summary.windKmh} km/h
              </span>
              <span className="inline-flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-[#0E7490]" />
                {summary.precipChance}% rain
              </span>
              <span>UV {summary.uvIndex}</span>
            </div>
          </div>
        </div>

        {/* Best Moment Score Badge */}
        <div
          className={`rounded-xl border px-3 py-2 text-right ${badgeColors[summary.bestMoment.badge]}`}
        >
          <div className="text-[10px] uppercase tracking-wider opacity-90 flex items-center justify-end gap-1">
            <Sparkles className="w-3 h-3" />
            <span>Best Moment Score</span>
          </div>
          <div className="font-mono-num text-base sm:text-lg font-bold leading-tight mt-0.5">
            {summary.bestMoment.score}/100 · {summary.bestMoment.badge}
          </div>
        </div>
      </div>

      {/* Time-of-Day Scrubber + Date Picker Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-7">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
            <Clock className="w-3 h-3 inline mr-1 -mt-0.5 text-[#8C6A1C]" />
            Time of Day Lighting &amp; Conditions
          </span>
          <div
            role="group"
            aria-label="Select time of day"
            className="flex flex-wrap gap-1.5"
          >
            {TIME_OF_DAY_PRESETS.map((preset) => {
              const active = preset.id === timeOfDay;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onTimeOfDayChange(preset.id)}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#8C6A1C] border-[#8C6A1C] text-white shadow-xs'
                      : 'bg-[#FAF7F0] border-[#DED8CA] text-[#1E293B] hover:border-[#8C6A1C]'
                  }`}
                >
                  {renderTimeIcon(preset.id, active)}
                  <span>{preset.label}</span>
                  <span
                    className={`font-mono-num text-[10px] ${active ? 'text-amber-100' : 'text-[#64748B]'}`}
                  >
                    {preset.clockText}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5">
          <label
            htmlFor={compact ? 'weather-date-compact' : 'weather-date-picker'}
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5"
          >
            <Calendar className="w-3 h-3 inline mr-1 -mt-0.5 text-[#0F4C3A]" />
            Travel Date &amp; Season Explorer
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              id={compact ? 'weather-date-compact' : 'weather-date-picker'}
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) onDateChange(e.target.value);
              }}
              className="min-h-[38px] rounded-lg border border-[#DED8CA] bg-[#FAF7F0] px-2.5 py-1 text-xs font-mono-num text-[#1E293B] focus:outline-none focus:border-[#8C6A1C]"
            />
            {seasonalQuickPicks.map((pick) => {
              const isSelected = selectedDate === pick.iso;
              return (
                <button
                  key={pick.label}
                  type="button"
                  onClick={() => onDateChange(pick.iso)}
                  className={`min-h-[36px] px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#0F4C3A] border-[#0F4C3A] text-white'
                      : 'bg-white border-[#DED8CA] text-[#475569] hover:border-[#8C6A1C]'
                  }`}
                >
                  {pick.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Best Moment Guidance Box */}
      <div className="rounded-xl bg-[#FAF7F0] border border-[#E5DFD3] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div>
          <span className="font-semibold text-[#0F4C3A]">Best Visit Window: </span>
          <span className="text-[#1E293B]">{summary.bestMoment.bestHoursWindow}</span>
          <span className="text-[#64748B]"> · Ideal Months: {summary.bestMoment.bestMonthsSummary}</span>
        </div>
        <div className="text-[#64748B] sm:text-right">{summary.bestMoment.advisory}</div>
      </div>

      {/* Forecast Strip over Time (Hourly vs 7-Day) */}
      {!compact && (
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Forecast Progression
            </span>
            <div className="inline-flex rounded-lg bg-[#F6F3ED] border border-[#DED8CA] p-0.5">
              <button
                type="button"
                onClick={() => setForecastTab('hourly')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  forecastTab === 'hourly'
                    ? 'bg-[#8C6A1C] text-white'
                    : 'text-[#475569] hover:text-[#1E293B]'
                }`}
              >
                Time of Day
              </button>
              <button
                type="button"
                onClick={() => setForecastTab('daily')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  forecastTab === 'daily'
                    ? 'bg-[#8C6A1C] text-white'
                    : 'text-[#475569] hover:text-[#1E293B]'
                }`}
              >
                7-Day Outlook
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-7 gap-2">
            {(forecastTab === 'hourly'
              ? summary.hourlyForecast
              : summary.dailyForecast
            ).map((pt) => (
              <div
                key={pt.label}
                className={`rounded-xl border px-2.5 py-2 text-center ${
                  pt.isBestMoment
                    ? 'bg-[#FAF7F0] border-[#8C6A1C]'
                    : 'bg-white border-[#EAE5DA]'
                }`}
              >
                <div className="text-[11px] font-semibold text-[#1E293B] font-mono-num">
                  {pt.label}
                </div>
                <div className="text-base font-bold text-[#8C6A1C] font-mono-num mt-0.5">
                  {pt.tempC}°C
                </div>
                <div className="text-[10px] text-[#64748B] truncate" title={pt.condition}>
                  {pt.condition}
                </div>
                {pt.isBestMoment && (
                  <div className="mt-1 text-[9px] font-bold uppercase tracking-wider text-[#0F4C3A]">
                    Best Window
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
