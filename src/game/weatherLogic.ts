export type TimeOfDayId = 'dawn' | 'morning' | 'midday' | 'golden' | 'night';

export type ClimateZone =
  | 'sahara'
  | 'imperial'
  | 'rif'
  | 'atlantic-north'
  | 'atlantic-south';

export interface TimeOfDayPreset {
  id: TimeOfDayId;
  label: string;
  localHour: number;
  clockText: string;
  skyDescription: string;
  overlayGradient: string;
  tempOffsetC: number;
  windFactor: number;
}

export interface WeatherForecastPoint {
  label: string;
  tempC: number;
  condition: string;
  windKmh: number;
  precipChance: number;
  uvIndex: number;
  isBestMoment?: boolean;
}

export interface BestMomentAssessment {
  score: number; // 0..100
  badge: 'Optimal' | 'Favorable' | 'Warm Midday' | 'Breezy';
  bestHoursWindow: string;
  bestMonthsSummary: string;
  advisory: string;
}

export interface DestinationWeatherSummary {
  source: 'google-weather-api' | 'seasonal-guide';
  condition: string;
  tempC: number;
  feelsLikeC: number;
  humidityPct: number;
  windKmh: number;
  uvIndex: number;
  precipChance: number;
  sunrise: string;
  sunset: string;
  bestMoment: BestMomentAssessment;
  hourlyForecast: WeatherForecastPoint[];
  dailyForecast: WeatherForecastPoint[];
}

export const TIME_OF_DAY_PRESETS: TimeOfDayPreset[] = [
  {
    id: 'dawn',
    label: 'Dawn',
    localHour: 6,
    clockText: '06:30',
    skyDescription: 'Crisp apricot sunrise & quiet medina lanes',
    overlayGradient:
      'linear-gradient(180deg, rgba(251, 146, 60, 0.24) 0%, rgba(30, 41, 59, 0.12) 60%, rgba(15, 23, 42, 0.34) 100%)',
    tempOffsetC: -6,
    windFactor: 0.72,
  },
  {
    id: 'morning',
    label: 'Morning',
    localHour: 9,
    clockText: '09:30',
    skyDescription: 'Clear turquoise sky & fresh morning air',
    overlayGradient:
      'linear-gradient(180deg, rgba(250, 247, 240, 0.08) 0%, rgba(15, 76, 58, 0.06) 100%)',
    tempOffsetC: -2,
    windFactor: 0.85,
  },
  {
    id: 'midday',
    label: 'Midday',
    localHour: 13,
    clockText: '13:30',
    skyDescription: 'High Moroccan sun & sharp zellige shadows',
    overlayGradient:
      'linear-gradient(180deg, rgba(253, 224, 71, 0.14) 0%, rgba(140, 106, 28, 0.10) 100%)',
    tempOffsetC: 4,
    windFactor: 1.15,
  },
  {
    id: 'golden',
    label: 'Golden Hour',
    localHour: 18,
    clockText: '18:15',
    skyDescription: 'Amber lantern glow & cool evening breeze',
    overlayGradient:
      'linear-gradient(180deg, rgba(217, 119, 6, 0.26) 0%, rgba(154, 52, 18, 0.22) 100%)',
    tempOffsetC: 0,
    windFactor: 0.95,
  },
  {
    id: 'night',
    label: 'Starlight',
    localHour: 21,
    clockText: '21:15',
    skyDescription: 'Indigo sky, brass lanterns & stargazing',
    overlayGradient:
      'linear-gradient(180deg, rgba(15, 23, 42, 0.56) 0%, rgba(9, 13, 22, 0.62) 100%)',
    tempOffsetC: -8,
    windFactor: 0.65,
  },
];

interface ClimateBaseline {
  monthlyAvgC: number[]; // Jan..Dec daytime high baseline
  windBaseKmh: number;
  humidityBase: number;
  rainPeakPct: number;
  bestMonthsLabel: string;
  idealWindow: string;
}

const CLIMATE_BASELINES: Record<ClimateZone, ClimateBaseline> = {
  sahara: {
    monthlyAvgC: [18, 21, 25, 29, 34, 39, 43, 42, 36, 29, 23, 18],
    windBaseKmh: 16,
    humidityBase: 22,
    rainPeakPct: 8,
    bestMonthsLabel: 'Oct – Apr (Mild Dunes & Crisp Starlight)',
    idealWindow: 'Dawn (06:00–09:00) & Golden Hour (17:00–19:00)',
  },
  imperial: {
    monthlyAvgC: [18, 20, 24, 27, 30, 35, 39, 39, 34, 28, 23, 19],
    windBaseKmh: 12,
    humidityBase: 40,
    rainPeakPct: 22,
    bestMonthsLabel: 'Mar – May & Sep – Nov (Warm Courtyards)',
    idealWindow: 'Morning (08:30–11:30) & Late Afternoon (16:30–19:00)',
  },
  rif: {
    monthlyAvgC: [14, 15, 18, 20, 24, 28, 32, 32, 28, 23, 18, 15],
    windBaseKmh: 14,
    humidityBase: 55,
    rainPeakPct: 35,
    bestMonthsLabel: 'Apr – Jun & Sep – Oct (Clear Rif Peaks)',
    idealWindow: 'Morning (08:00–11:00) before mountain haze rises',
  },
  'atlantic-north': {
    monthlyAvgC: [17, 18, 20, 21, 23, 25, 27, 28, 26, 24, 20, 18],
    windBaseKmh: 22,
    humidityBase: 68,
    rainPeakPct: 28,
    bestMonthsLabel: 'Apr – Oct (Trade-Wind Ocean Breeze)',
    idealWindow: 'Morning (09:00–12:00) & Sunset Ramparts (17:30–19:30)',
  },
  'atlantic-south': {
    monthlyAvgC: [20, 21, 23, 24, 25, 27, 29, 29, 28, 26, 23, 21],
    windBaseKmh: 19,
    humidityBase: 62,
    rainPeakPct: 16,
    bestMonthsLabel: 'Year-Round · Peak Mar – Jun & Sep – Nov',
    idealWindow: 'Morning (09:00–12:30) & Golden Hour Coastline',
  },
};

export function getTimeOfDayPreset(id: TimeOfDayId): TimeOfDayPreset {
  return TIME_OF_DAY_PRESETS.find((t) => t.id === id) ?? TIME_OF_DAY_PRESETS[3];
}

export function formatIsoDateLocal(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getShortDayLabel(dateIso: string): string {
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateIso;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function evaluateBestMoment(
  zone: ClimateZone,
  tempC: number,
  windKmh: number,
  precipChance: number,
  timeOfDay: TimeOfDayId,
): BestMomentAssessment {
  const baseline = CLIMATE_BASELINES[zone];

  // Comfort score peaks around 19°C - 26°C with moderate wind and low rain
  const tempPenalty =
    tempC >= 18 && tempC <= 26
      ? 0
      : tempC < 18
        ? (18 - tempC) * 2.5
        : (tempC - 26) * 2.8;
  const windPenalty = windKmh > 28 ? (windKmh - 28) * 1.1 : 0;
  const rainPenalty = precipChance * 0.45;
  const timeBonus = timeOfDay === 'morning' || timeOfDay === 'golden' ? 8 : 0;

  const rawScore = Math.round(
    Math.max(25, Math.min(99, 94 - tempPenalty - windPenalty - rainPenalty + timeBonus)),
  );

  let badge: BestMomentAssessment['badge'] = 'Favorable';
  if (rawScore >= 82) badge = 'Optimal';
  else if (tempC >= 32) badge = 'Warm Midday';
  else if (windKmh >= 26) badge = 'Breezy';

  let advisory = 'Comfortable visibility and golden Moroccan light for outdoor exploring.';
  if (tempC >= 33) {
    advisory =
      'High afternoon heat — plan dunes or open medina walks for Dawn or Golden Hour.';
  } else if (precipChance >= 30) {
    advisory =
      'Light Atlantic or mountain shower possible — covered souks and riads are ideal.';
  } else if (windKmh >= 26) {
    advisory =
      'Brisk coastal trade winds — bring a light layer along seafront ramparts.';
  } else if (timeOfDay === 'night') {
    advisory =
      'Cool evening temperatures — lantern-lit squares and desert stargazing shine.';
  }

  return {
    score: rawScore,
    badge,
    bestHoursWindow: baseline.idealWindow,
    bestMonthsSummary: baseline.bestMonthsLabel,
    advisory,
  };
}

function getConditionLabel(
  zone: ClimateZone,
  precipChance: number,
  windKmh: number,
  timeOfDay: TimeOfDayId,
): string {
  if (timeOfDay === 'night') {
    return precipChance > 28 ? 'Partly Cloudy Night' : 'Clear Starlight Sky';
  }
  if (precipChance >= 32) return 'Passing Mountain Showers';
  if (zone === 'atlantic-north' && windKmh >= 23) return 'Breezy Atlantic Sun';
  if (zone === 'sahara' && windKmh >= 22) return 'Sunlit & Breezy Dunes';
  if (precipChance >= 18) return 'Scattered Sun & Clouds';
  return timeOfDay === 'golden' ? 'Clear Amber Sunset' : 'Clear Moroccan Sun';
}

interface RawWeatherApiResponse {
  source?: 'google-weather-api' | 'seasonal-guide';
  current?: {
    temperature?: { degrees?: number };
    feelsLikeTemperature?: { degrees?: number };
    relativeHumidity?: number;
    wind?: { speed?: { value?: number } };
    uvIndex?: number;
    precipitation?: { probability?: { percent?: number } };
    weatherCondition?: { description?: { text?: string } };
  };
  daily?: {
    forecastDays?: Array<{
      displayDate?: { year?: number; month?: number; day?: number };
      maxTemperature?: { degrees?: number };
      minTemperature?: { degrees?: number };
      daytimeForecast?: {
        weatherCondition?: { description?: { text?: string } };
        precipitation?: { probability?: { percent?: number } };
        wind?: { speed?: { value?: number } };
        uvIndex?: number;
      };
    }>;
  };
  hourly?: {
    forecastHours?: Array<{
      displayDateTime?: { hours?: number };
      temperature?: { degrees?: number };
      weatherCondition?: { description?: { text?: string } };
      precipitation?: { probability?: { percent?: number } };
      wind?: { speed?: { value?: number } };
      uvIndex?: number;
    }>;
  };
}

/**
 * Combines live Google Maps Platform Weather API data (when available) with deterministic
 * date + time-of-day seasonal calculations so users can explore any date and time of day.
 */
export function buildDestinationWeatherSummary(params: {
  zone: ClimateZone;
  dateIso: string;
  timeOfDay: TimeOfDayId;
  liveApiData?: RawWeatherApiResponse | null;
}): DestinationWeatherSummary {
  const { zone, dateIso, timeOfDay, liveApiData } = params;
  const baseline = CLIMATE_BASELINES[zone];
  const preset = getTimeOfDayPreset(timeOfDay);

  const parts = dateIso.split('-').map(Number);
  const monthIdx =
    parts.length === 3 && parts[1] >= 1 && parts[1] <= 12 ? parts[1] - 1 : 3;
  const dayNum = parts.length === 3 && parts[2] >= 1 && parts[2] <= 31 ? parts[2] : 15;

  const isWinterRainSeason = monthIdx <= 2 || monthIdx >= 10;
  const seasonalRain = isWinterRainSeason
    ? baseline.rainPeakPct
    : Math.max(2, Math.round(baseline.rainPeakPct * 0.28));

  const dayDrift = ((dayNum % 5) - 2) * 0.8;
  const baseDayHighC = baseline.monthlyAvgC[monthIdx] + dayDrift;

  // Check if live Google Weather API returned real current & daily forecast
  const hasLiveWeather =
    liveApiData?.source === 'google-weather-api' && Boolean(liveApiData.current);

  const liveMatchingDay = liveApiData?.daily?.forecastDays?.find((fd) => {
    if (!fd.displayDate) return false;
    const fdIso = `${fd.displayDate.year}-${String(fd.displayDate.month).padStart(2, '0')}-${String(fd.displayDate.day).padStart(2, '0')}`;
    return fdIso === dateIso;
  });

  const liveMatchingHour = liveApiData?.hourly?.forecastHours?.find(
    (fh) => Math.abs((fh.displayDateTime?.hours ?? -99) - preset.localHour) <= 1,
  );

  const todayIso = formatIsoDateLocal(new Date());
  const usingLiveNow = hasLiveWeather && dateIso === todayIso;

  let tempC = Math.round(baseDayHighC + preset.tempOffsetC);
  let windKmh = Math.round(baseline.windBaseKmh * preset.windFactor);
  let precipChance = seasonalRain;
  let humidityPct = baseline.humidityBase;
  let uvIndex =
    timeOfDay === 'midday' ? 8 : timeOfDay === 'morning' ? 5 : timeOfDay === 'golden' ? 2 : 0;
  let condition = getConditionLabel(zone, precipChance, windKmh, timeOfDay);

  if (usingLiveNow && liveMatchingHour?.temperature?.degrees !== undefined) {
    tempC = Math.round(liveMatchingHour.temperature.degrees);
    windKmh = Math.round(liveMatchingHour.wind?.speed?.value ?? windKmh);
    precipChance = Math.round(
      liveMatchingHour.precipitation?.probability?.percent ?? precipChance,
    );
    uvIndex = liveMatchingHour.uvIndex ?? uvIndex;
    condition =
      liveMatchingHour.weatherCondition?.description?.text || condition;
  } else if (usingLiveNow && liveApiData?.current?.temperature?.degrees !== undefined) {
    tempC = Math.round(
      liveApiData.current.temperature.degrees + preset.tempOffsetC * 0.45,
    );
    humidityPct = Math.round(liveApiData.current.relativeHumidity ?? humidityPct);
    windKmh = Math.round(liveApiData.current.wind?.speed?.value ?? windKmh);
    precipChance = Math.round(
      liveApiData.current.precipitation?.probability?.percent ?? precipChance,
    );
    condition =
      liveApiData.current.weatherCondition?.description?.text || condition;
  } else if (liveMatchingDay?.maxTemperature?.degrees !== undefined) {
    tempC = Math.round(liveMatchingDay.maxTemperature.degrees + preset.tempOffsetC);
    windKmh = Math.round(
      (liveMatchingDay.daytimeForecast?.wind?.speed?.value ?? baseline.windBaseKmh) *
        preset.windFactor,
    );
    precipChance = Math.round(
      liveMatchingDay.daytimeForecast?.precipitation?.probability?.percent ?? precipChance,
    );
    condition =
      liveMatchingDay.daytimeForecast?.weatherCondition?.description?.text || condition;
  }

  // Generate hourly progression for the selected date
  const hourlyForecast: WeatherForecastPoint[] = TIME_OF_DAY_PRESETS.map((tp) => {
    const hTemp = Math.round(baseDayHighC + tp.tempOffsetC);
    const hWind = Math.round(baseline.windBaseKmh * tp.windFactor);
    const score = evaluateBestMoment(zone, hTemp, hWind, precipChance, tp.id).score;
    return {
      label: tp.clockText,
      tempC: hTemp,
      condition: getConditionLabel(zone, precipChance, hWind, tp.id),
      windKmh: hWind,
      precipChance,
      uvIndex: tp.id === 'midday' ? 8 : tp.id === 'morning' ? 5 : tp.id === 'golden' ? 2 : 0,
      isBestMoment: score >= 82,
    };
  });

  // Generate 7-day forecast starting from selected date
  const startDt =
    parts.length === 3 && !parts.some(Number.isNaN)
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();

  const dailyForecast: WeatherForecastPoint[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startDt);
    d.setDate(startDt.getDate() + i);
    const iso = formatIsoDateLocal(d);
    const liveDay = liveApiData?.daily?.forecastDays?.find((fd) => {
      if (!fd.displayDate) return false;
      const fdIso = `${fd.displayDate.year}-${String(fd.displayDate.month).padStart(2, '0')}-${String(fd.displayDate.day).padStart(2, '0')}`;
      return fdIso === iso;
    });

    const mIdx = d.getMonth();
    const fallbackHigh = Math.round(
      baseline.monthlyAvgC[mIdx] + (((d.getDate() + i) % 5) - 2) * 0.9,
    );
    const dTemp =
      liveDay?.maxTemperature?.degrees !== undefined
        ? Math.round(liveDay.maxTemperature.degrees)
        : fallbackHigh;
    const dWind = Math.round(
      liveDay?.daytimeForecast?.wind?.speed?.value ?? baseline.windBaseKmh,
    );
    const dRain = Math.round(
      liveDay?.daytimeForecast?.precipitation?.probability?.percent ?? seasonalRain,
    );
    const assess = evaluateBestMoment(zone, dTemp, dWind, dRain, 'golden');

    return {
      label: i === 0 ? 'Selected' : d.toLocaleDateString('en-US', { weekday: 'short' }),
      tempC: dTemp,
      condition:
        liveDay?.daytimeForecast?.weatherCondition?.description?.text ||
        getConditionLabel(zone, dRain, dWind, 'morning'),
      windKmh: dWind,
      precipChance: dRain,
      uvIndex: liveDay?.daytimeForecast?.uvIndex ?? 6,
      isBestMoment: assess.score >= 80,
    };
  });

  const bestMoment = evaluateBestMoment(zone, tempC, windKmh, precipChance, timeOfDay);

  return {
    source: hasLiveWeather ? 'google-weather-api' : 'seasonal-guide',
    condition,
    tempC,
    feelsLikeC: tempC + (windKmh > 22 ? -2 : tempC > 30 ? 2 : 0),
    humidityPct,
    windKmh,
    uvIndex,
    precipChance,
    sunrise: monthIdx >= 4 && monthIdx <= 8 ? '06:18' : '07:12',
    sunset: monthIdx >= 4 && monthIdx <= 8 ? '20:24' : '17:58',
    bestMoment,
    hourlyForecast,
    dailyForecast,
  };
}
