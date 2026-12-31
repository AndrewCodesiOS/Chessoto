import type { TimeOfDay, WeatherType } from './types';

/**
 * GDD §9.4: Snow is strictly restricted to calendar dates December 10 through February 25.
 */
export function isSnowSeason(date: Date = new Date()): boolean {
  const month = date.getMonth() + 1; // 1-12
  const day = date.getDate();
  if (month === 12 && day >= 10) return true;
  if (month === 1) return true;
  if (month === 2 && day <= 25) return true;
  return false;
}

export function getTimeOfDayFromHour(hour: number): TimeOfDay {
  if (hour >= 6 && hour < 10) return 'morning';
  if (hour >= 10 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

export function formatClock(date: Date): string {
  const h = date.getHours();
  const m = date.getMinutes().toString().padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hr12 = h % 12 === 0 ? 12 : h % 12;
  return `${hr12}:${m} ${ampm}`;
}

/**
 * Deterministically picks natural weather for the current date & 2-hour block
 * so weather changes smoothly over real time and honors seasonal snow rules.
 */
export function computeRealTimeWeather(date: Date = new Date()): WeatherType {
  const blockSeed =
    date.getFullYear() * 10000 +
    (date.getMonth() + 1) * 100 +
    date.getDate() * 13 +
    Math.floor(date.getHours() / 2);

  const roll = Math.abs(Math.sin(blockSeed * 12.9898) * 43758.5453) % 1;
  const canSnow = isSnowSeason(date);

  if (canSnow && roll < 0.28) return 'snow';
  if (roll < 0.52) return 'sunny';
  if (roll < 0.75) return 'overcast';
  if (roll < 0.91) return 'light_rain';
  return 'thunderstorm';
}

export const WEATHER_LABELS: Record<WeatherType, string> = {
  sunny: 'Sunny',
  overcast: 'Overcast',
  light_rain: 'Light Rain',
  thunderstorm: 'Thunderstorm',
  snow: 'Snow',
};

export const TIME_LABELS: Record<TimeOfDay, string> = {
  morning: 'Morning',
  day: 'Daytime',
  dusk: 'Dusk',
  night: 'Night',
};
