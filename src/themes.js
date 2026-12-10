export const classicTheme = {
  name: 'Classic',
  background: '#111b29',
  glow: '#1b3038',
  border: '#324157',
  text: '#f1f5f9',
  mutedText: '#b0bfd1',
  accent: '#71e0a4',
  icon: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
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
      glow: '#302653',
      border: '#595b91',
      text: '#fff9ec',
      mutedText: '#c9cbea',
      accent: '#ffe29b',
      icon: 'M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2 2m8.8 8.8 2 2m0-12.8-2 2m-8.8 8.8-2 2M12 8l1 3 3 1-3 1-1 3-1-3-3-1 3-1z',
      levels: ['#303358', '#76552d', '#a87932', '#e8b757', '#ffe6a3'],
    },
  },
  {
    start: '02-08',
    end: '02-14',
    theme: {
      name: 'Valentine’s Day',
      background: '#2a1626',
      glow: '#492339',
      border: '#83546c',
      text: '#fff1f6',
      mutedText: '#e9c6d7',
      accent: '#ffb4c9',
      icon: 'M12 20s-8.5-5.1-8.5-10.8a4.7 4.7 0 0 1 8.5-2.8 4.7 4.7 0 0 1 8.5 2.8C20.5 14.9 12 20 12 20Z',
      levels: ['#503047', '#813752', '#b74a70', '#ed7098', '#ffc1d6'],
    },
  },
  {
    start: '03-20',
    end: '04-30',
    theme: {
      name: 'Spring',
      background: '#15261e',
      glow: '#2d3a2a',
      border: '#557258',
      text: '#f0fae8',
      mutedText: '#d3e1c5',
      accent: '#d8ef9c',
      icon: 'M12 21v-9M12 18c-5 0-8-3-8-7 4 0 7 2 8 7Zm0-3c0-5 3-8 8-8 0 4-3 8-8 8Zm0-3c-3-2-4-5-2-9 4 2 5 6 2 9Z',
      levels: ['#304238', '#3b7142', '#5f9c53', '#8acf70', '#d9ee96'],
    },
  },
  {
    start: '06-01',
    end: '08-31',
    theme: {
      name: 'Summer',
      background: '#17252e',
      glow: '#363135',
      border: '#756150',
      text: '#fff4e3',
      mutedText: '#e8cfb5',
      accent: '#ffc080',
      icon: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2',
      levels: ['#394147', '#8d4930', '#c9693b', '#f99857', '#ffd384'],
    },
  },
  {
    start: '10-25',
    end: '10-31',
    theme: {
      name: 'Halloween',
      background: '#221629',
      glow: '#3b2037',
      border: '#68436e',
      text: '#fff4e3',
      mutedText: '#d7c3db',
      accent: '#ffb664',
      icon: 'M12 7c-2.5-2-6.5-1.5-8 2.5-2.4 6 2 11.5 8 10.5 6 1 10.4-4.5 8-10.5-1.5-4-5.5-4.5-8-2.5ZM12 7c0-2 1-3.5 3-4M7 12l1.5-1.5L10 12m4 0 1.5-1.5L17 12m-8 4q3 2 6 0',
      levels: ['#3a2b44', '#853919', '#b65320', '#eb792f', '#ffb66b'],
    },
  },
  {
    start: '12-01',
    end: '12-26',
    theme: {
      name: 'Christmas',
      background: '#10241d',
      glow: '#203e2f',
      border: '#4c735f',
      text: '#fff4e6',
      mutedText: '#c1d9c8',
      accent: '#ffd28d',
      icon: 'm12 2-5.5 7H10l-5 6.5h4.5L6 19h12l-3.5-3.5H19L14 9h3.5L12 2Zm0 17v3',
      levels: ['#263e33', '#78383f', '#b54551', '#e66a68', '#ffaaa2'],
    },
  },
];

export function themeForDate(date) {
  const monthDay = date.toISOString().slice(5, 10);
  const season = seasons.find(({ start, end }) => start <= monthDay && monthDay <= end);
  return season?.theme ?? classicTheme;
}
