import { DayKey } from './models';

const dayMs = 86_400_000;
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const shortFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const weekdayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' });

export function today(now = new Date()): DayKey {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}
export function isDate(value: unknown): value is DayKey {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}
export const dayNumber = (date: DayKey) => Date.parse(date + 'T00:00:00Z') / dayMs;
export const offsetDate = (date: DayKey, offset: number) =>
  new Date((dayNumber(date) + offset) * dayMs).toISOString().slice(0, 10);
export const formatDate = (date: DayKey) => dateFormat.format(dayNumber(date) * dayMs);
export const shortDate = (date: DayKey) => shortFormat.format(dayNumber(date) * dayMs);
export const weekday = (date: DayKey) => weekdayFormat.format(dayNumber(date) * dayMs);
export function ageOn(birthDate: DayKey, date: DayKey): number {
  return (
    Number(date.slice(0, 4)) - Number(birthDate.slice(0, 4)) - Number(date.slice(5) < birthDate.slice(5))
  );
}
