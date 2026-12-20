export type ForecastDay = {
  date: string;
  label: string;
  code: number;
  rain: number | null;
  high: number | null;
};

type Daily = {
  time?: string[];
  weather_code?: number[];
  precipitation_probability_max?: number[];
  temperature_2m_max?: number[];
};

export function forecastDays(data?: Daily): ForecastDay[] {
  if (!Array.isArray(data?.time)) return [];
  return data.time.slice(0, 3).flatMap((date, i) => {
    const code = data.weather_code?.[i];
    if (code == null || !Number.isFinite(code) || !/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date))) return [];
    const label = new Date(date).toLocaleDateString("en-IN", {day:"numeric", month:"short", timeZone:"Asia/Kolkata"});
    const rain = data.precipitation_probability_max?.[i];
    const high = data.temperature_2m_max?.[i];
    return [{date, label, code,
      rain: rain != null && Number.isFinite(rain) && rain >= 0 && rain <= 100 ? Math.round(rain) : null,
      high: high != null && Number.isFinite(high) ? Math.round(high) : null}];
  });
}

// Open-Meteo WMO codes. These are forecast highlights, not official warnings.
export function weatherNotice(current: number, days: ForecastDay[]) {
  const describe = (code: number) => {
    if ([95, 96, 97, 99].includes(code)) return "Thunderstorms";
    if ([65, 82].includes(code)) return "Heavy rain";
    if ([45, 48].includes(code)) return "Fog";
  };
  if (describe(current)) return describe(current) + " in the current forecast.";
  const alerts = days.filter(d => describe(d.code)).map(d => d.label + " · " + describe(d.code));
  return alerts.length ? alerts.join(" / ") : null;
}
