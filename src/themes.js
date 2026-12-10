export const classicTheme = {
  name: 'Classic',
  background: '#111b29',
  border: '#324157',
  text: '#f1f5f9',
  mutedText: '#b0bfd1',
  accent: '#71e0a4',
  levels: ['#283548', '#1e684e', '#23845e', '#36b37e', '#71e0a4'],
};

// The month-day ranges are inclusive and repeat every year in UTC.
const seasons = [
  {
    start: '01-01',
    end: '01-07',
    theme: {
      name: 'New Year',
      background: '#181b3d',
      border: '#595b91',
      text: '#fff9ec',
      mutedText: '#c9cbea',
      accent: '#ffe29b',
      levels: ['#303358', '#76552d', '#a87932', '#e8b757', '#ffe6a3'],
    },
  },
  {
    start: '10-25',
    end: '10-31',
    theme: {
      name: 'Halloween',
      background: '#221629',
      border: '#68436e',
      text: '#fff4e3',
      mutedText: '#d7c3db',
      accent: '#ffb664',
      levels: ['#3a2b44', '#853919', '#b65320', '#eb792f', '#ffb66b'],
    },
  },
  {
    start: '12-01',
    end: '12-26',
    theme: {
      name: 'Christmas',
      background: '#10241d',
      border: '#4c735f',
      text: '#fff4e6',
      mutedText: '#c1d9c8',
      accent: '#ffd28d',
      levels: ['#263e33', '#78383f', '#b54551', '#e66a68', '#ffaaa2'],
    },
  },
];

export function themeForDate(date) {
  const monthDay = date.toISOString().slice(5, 10);
  const season = seasons.find(({ start, end }) => start <= monthDay && monthDay <= end);
  return season?.theme ?? classicTheme;
}
