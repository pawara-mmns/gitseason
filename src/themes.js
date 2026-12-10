import { themes } from '../pages/theme-catalog.js';

export const classicTheme = themes.classic;

// The month-day ranges are inclusive and repeat every year in UTC.
const seasons = [
  { key: 'new-year', start: '01-01', end: '01-07' },
  { key: 'valentines', start: '02-08', end: '02-14' },
  { key: 'spring', start: '03-20', end: '04-30' },
  { key: 'summer', start: '06-01', end: '08-31' },
  { key: 'halloween', start: '10-25', end: '10-31' },
  { key: 'christmas', start: '12-01', end: '12-26' },
];

export function themeForDate(date) {
  const monthDay = date.toISOString().slice(5, 10);
  const season = seasons.find(({ start, end }) => start <= monthDay && monthDay <= end);
  return themes[season?.key ?? 'classic'];
}
