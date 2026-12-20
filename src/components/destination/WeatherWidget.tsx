"use client";

import { useEffect, useState } from "react";
import { Droplets, Wind } from "lucide-react";
import { localPlaces } from "@/lib/tripPlaces";
import { forecastDays, weatherNotice, type ForecastDay } from "@/lib/travelForecast";
import LocalEvents from "./LocalEvents";

interface Props {
  region: string;
  bestSeason: string;
  slug?: string;
  label?: string;
  point?: { lat: number; lng: number };
}

interface LiveWeather {
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  isDay: number;
  days: ForecastDay[];
  time: string;
}

const REGION_COORDS: Record<string, { lat: number; lon: number; name: string }> = {
  alibaug: { lat: 18.6531, lon: 72.8777, name: "Alibaug" },
  raigad: { lat: 18.2357, lon: 73.4443, name: "Raigad" },
  sindhudurg: { lat: 16.0592, lon: 73.4687, name: "Sindhudurg" },
  tarkarli: { lat: 16.0354, lon: 73.4907, name: "Tarkarli" },
  malvan: { lat: 16.0617, lon: 73.4678, name: "Malvan" },
  ratnagiri: { lat: 16.9902, lon: 73.3120, name: "Ratnagiri" },
  dapoli: { lat: 17.7570, lon: 73.1834, name: "Dapoli" },
  guhagar: { lat: 17.4883, lon: 73.1970, name: "Guhagar" },
  vengurla: { lat: 15.8617, lon: 73.6333, name: "Vengurla" },
  sawantwadi: { lat: 15.9042, lon: 73.8208, name: "Sawantwadi" },
  devgad: { lat: 16.3764, lon: 73.3768, name: "Devgad" },
  kashid: { lat: 18.4357, lon: 72.9102, name: "Kashid" },
  murud: { lat: 18.3283, lon: 72.9628, name: "Murud" },
  ganpatipule: { lat: 17.1477, lon: 73.2687, name: "Ganpatipule" },
  chiplun: { lat: 17.5323, lon: 73.5186, name: "Chiplun" },
};

function getCoords(regionName: string) {
  const norm = regionName?.toLowerCase().trim() || "";
  for (const [key, value] of Object.entries(REGION_COORDS)) {
    if (norm.includes(key)) {
      return value;
    }
  }
  return null;
}

function getWeatherInfo(code: number, isDay: number = 1): { label: string; emoji: string } {
  switch (code) {
    case 0:
      return { label: isDay ? "Clear & Sunny" : "Clear Night", emoji: isDay ? "☀️" : "🌙" };
    case 1:
      return { label: isDay ? "Mainly Sunny" : "Mainly Clear", emoji: isDay ? "🌤️" : "🌤️" };
    case 2:
      return { label: "Partly Cloudy", emoji: "⛅" };
    case 3:
      return { label: "Overcast", emoji: "☁️" };
    case 45:
    case 48:
      return { label: "Misty Fog", emoji: "🌫️" };
    case 51:
    case 53:
    case 55:
      return { label: "Light Drizzle", emoji: "🌦️" };
    case 61:
    case 63:
    case 65:
      return { label: "Rainy", emoji: "🌧️" };
    case 80:
    case 81:
    case 82:
      return { label: "Passing Showers", emoji: "🌦️" };
    case 95:
    case 96:
    case 99:
      return { label: "Thunderstorms", emoji: "⛈️" };
    default:
      return { label: "Other conditions", emoji: "🌡️" };
  }
}

export default function WeatherWidget({ region, bestSeason, slug, point, label }: Props) {
  const [weather, setWeather] = useState<LiveWeather | null>(null);
  const [loading, setLoading] = useState(true);

  const place = localPlaces.find(p => p.id === slug);
  const pin = point || place;
  const matched = pin && Number.isFinite(pin.lat) && Number.isFinite(pin.lng) && (pin.lat || pin.lng)
    ? { lat: pin.lat, lon: pin.lng, name: label || place?.name }
    : getCoords(region);
  const lat = matched?.lat, lon = matched?.lon;
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    setWeather(null);
    if (lat == null || lon == null) {
      setLoading(false);
      return;
    }
    setLoading(true);
    let isMounted = true;
    const cacheKey = `vk_forecast_v1_${lat}_${lon}`;

    if (typeof window !== "undefined") {
      try {
        const cached = sessionStorage.getItem(cacheKey);
        if (cached) {
          const { data, time } = JSON.parse(cached);
          if (Date.now() - time < 30 * 60 * 1000) {
            setWeather(data);
            setLoading(false);
            return;
          }
        }
      } catch {}
    }

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=weather_code,precipitation_probability_max,temperature_2m_max&forecast_days=3&timezone=Asia%2FKolkata`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch weather");
        return res.json();
      })
      .then((data) => {
        if (!isMounted) return;
        const current = data?.current;
        if (typeof current?.time === "string" && [current.temperature_2m, current.apparent_temperature,
          current.relative_humidity_2m, current.wind_speed_10m, current.weather_code].every(Number.isFinite)) {
          const parsedWeather: LiveWeather = {
            temperature: Math.round(data.current.temperature_2m),
            feelsLike: Math.round(data.current.apparent_temperature),
            humidity: data.current.relative_humidity_2m,
            windSpeed: Math.round(data.current.wind_speed_10m),
            weatherCode: data.current.weather_code,
            isDay: current.is_day ?? 1,
            time: current.time.slice(11, 16),
            days: forecastDays(data.daily),
          };
          setWeather(parsedWeather);
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify({ data: parsedWeather, time: Date.now() }));
          } catch {}
        }
        setLoading(false);
      })
      .catch(() => {
        if (isMounted) setLoading(false);
      }).finally(() => clearTimeout(timer));

    return () => {
      isMounted = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [lat, lon, refresh]);

  const weatherInfo = weather ? getWeatherInfo(weather.weatherCode, weather.isDay) : null;
  const notice = weather && weatherNotice(weather.weatherCode, weather.days);

  return (
    <div className="bg-white rounded-3xl p-5 border border-[#d6e2d4] shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-bold tracking-wider uppercase text-[#2D6A4F] flex items-center gap-1.5">
          <span>🌦️</span> Climate & Weather
        </h3>

        {weather && <span className="text-xs text-[#526b58]">{weather.time} IST</span>}
      </div>

      {/* Live Weather Card */}
      {loading ? (
        <div className="h-24 bg-[#edf3eb] rounded-2xl animate-pulse flex items-center justify-center">
          <p className="text-xs text-[#526b58] font-medium">Fetching real-time weather...</p>
        </div>
      ) : weather && weatherInfo ? (
        <div className="bg-[#edf3eb] rounded-2xl p-4 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-4xl">{weatherInfo.emoji}</span>
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-black text-[#102416]">
                    {weather.temperature}°C
                  </span>
                  <span className="text-xs font-semibold text-[#526b58]">
                    {weatherInfo.label}
                  </span>
                </div>
                <p className="text-[11px] text-[#526b58] font-medium mt-0.5">
                  Feels like {weather.feelsLike}°C in {matched?.name}
                </p>
              </div>
            </div>
          </div>

          {/* Micro Stats Grid */}
          <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-[#d8e5d5]">
            <div className="flex items-center gap-2 bg-white/70 px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#142e1b]">
              <Droplets size={14} className="text-blue-500 shrink-0" />
              <span>Humidity: <strong>{weather.humidity}%</strong></span>
            </div>
            <div className="flex items-center gap-2 bg-white/70 px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#142e1b]">
              <Wind size={14} className="text-teal-600 shrink-0" />
              <span>Wind: <strong>{weather.windSpeed} km/h</strong></span>
            </div>
          </div>
          {notice && <p role="status" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-950">{notice}</p>}
          {weather.days.length > 0 && <details className="mt-2 text-xs text-[#204e3a]">
            <summary className="py-3 cursor-pointer font-bold">3-day forecast</summary>
            {weather.days.map(day => <div key={day.date} className="flex flex-wrap gap-2 justify-between py-2 border-t border-[#d8e5d5]">
              <strong>{day.label}</strong>
              <span>{getWeatherInfo(day.code).label}</span>
              <span>{day.high != null && day.high + "°C high"} {day.rain != null && " · " + day.rain + "% rain"}</span>
            </div>)}
          </details>}
          <a className="text-xs underline text-[#365841]" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Forecast by Open-Meteo</a>
        </div>
      ) : (
        <div className="bg-[#edf3eb] rounded-2xl p-3.5 mb-4 text-center">
          <p className="text-xs text-[#526b58] font-medium">
            Weather unavailable. {matched && <button type="button" className="underline py-2" onClick={() => setRefresh(n => n + 1)}>Try again</button>}
          </p>
        </div>
      )}

      <a href="https://mausam.imd.gov.in/" target="_blank" rel="noopener noreferrer"
        className="text-xs text-[#204e3a] underline font-semibold py-2 inline-block">Check official IMD warnings ↗</a>
      <LocalEvents region={region} slug={slug} />

      {/* Best Season Recommendation */}
      {bestSeason && (
        <div className="flex items-center justify-between pt-3 mt-4 border-t border-[#edf3eb]">
          <span className="text-xs text-[#526b58] font-medium">Recommended travel window:</span>
          <span className="text-xs font-bold text-[#1a3824] bg-[#dce7da] px-3 py-1 rounded-full border border-[#cadbc7]">
            {bestSeason}
          </span>
        </div>
      )}
    </div>
  );
}
