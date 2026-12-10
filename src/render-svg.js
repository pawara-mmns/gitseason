import { classicTheme } from './themes.js';

const dayInMilliseconds = 86_400_000;
const numberFormat = new Intl.NumberFormat('en-US');
const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
const weekdayLabels = ['Sun', '', 'Tue', '', 'Thu', '', 'Sat'];

const plotLeft = 56;
const plotTop = 70;
const cellSize = 11;
const stride = 15;

function cell(x, y, level, fill, title) {
  const rect = `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="3" data-level="${level}" fill="${fill}"`;
  return title ? `${rect}><title>${title}</title></rect>` : `${rect}/>`;
}

export function renderSvg({ username, total, days }, theme = classicTheme) {
  const firstDay = days[0];
  const lastDay = days.at(-1);
  const weekStart = firstDay.timestamp - new Date(firstDay.timestamp).getUTCDay() * dayInMilliseconds;
  const summary = `${numberFormat.format(total)} ${total === 1 ? 'contribution' : 'contributions'}`;
  const usernameSize = username.length > 29 ? 16 : 21;
  const monthLabels = [];
  let previousLabelWeek = -3;

  const cells = days.map(({ date, timestamp, count, level }) => {
    const index = (timestamp - weekStart) / dayInMilliseconds;
    const week = Math.floor(index / 7);
    const x = plotLeft + week * stride;
    const month = monthFormat.format(timestamp);

    // Leave room for each label, including a short partial month at either edge.
    if (month !== monthLabels.at(-1)?.month && week - previousLabelWeek >= 3) {
      monthLabels.push({ month, x });
      previousLabelWeek = week;
    }

    const y = plotTop + (index % 7) * stride;
    const title = `${date} · ${numberFormat.format(count)} ${count === 1 ? 'contribution' : 'contributions'}`;
    return cell(x, y, level, theme.levels[level], title);
  });

  const weekdays = weekdayLabels.flatMap((label, index) => label
    ? [`<text x="24" y="${plotTop + index * stride + 9}">${label}</text>`]
    : []);
  const months = monthLabels.map(({ month, x }) => `<text x="${x}" y="62">${month}</text>`);
  const legend = theme.levels.map((color, level) => cell(750 + level * stride, 189, level, color));

  // The fetcher validates the handle, dates, and numbers before they reach XML.
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" width="888" height="220" viewBox="0 0 888 220" role="img" aria-labelledby="title description" data-gitseason-theme="1">',
    `  <title id="title">GitHub contribution calendar for @${username}</title>`,
    `  <desc id="description">${summary} from ${firstDay.date} to ${lastDay.date}. Columns are weeks and rows are days, starting on Sunday. ${theme.name} theme.</desc>`,
    '  <defs>',
    '    <linearGradient id="card-background" x1="0%" y1="0%" x2="100%" y2="85%">',
    `      <stop offset="0%" data-theme-stop-color="background" stop-color="${theme.background}"/>`,
    `      <stop offset="100%" data-theme-stop-color="glow" stop-color="${theme.glow}"/>`,
    '    </linearGradient>',
    '  </defs>',
    `  <rect x="0.5" y="0.5" width="887" height="219" rx="16" fill="url(#card-background)" data-theme-stroke="border" stroke="${theme.border}"/>`,
    `  <path d="M24 47h840" data-theme-stroke="border" stroke="${theme.border}" opacity=".65"/>`,
    '  <g font-family="system-ui, sans-serif">',
    `    <text x="24" y="34" data-theme-fill="text" fill="${theme.text}" font-size="${usernameSize}" font-weight="700">@${username}</text>`,
    '    <g transform="translate(652 13)">',
    `      <rect width="212" height="28" rx="14" data-theme-fill="background" fill="${theme.background}" data-theme-stroke="border" stroke="${theme.border}"/>`,
    `      <path d="${theme.icon}" transform="translate(10 5) scale(.75)" fill="none" data-theme-icon="" data-theme-stroke="accent" stroke="${theme.accent}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"/>`,
    `      <text x="35" y="18.5" data-theme-label="" data-theme-fill="accent" fill="${theme.accent}" font-size="12.5" font-weight="700">GitSeason · ${theme.name}</text>`,
    '    </g>',
    `    <g data-theme-fill="mutedText" fill="${theme.mutedText}" font-size="11">`,
    ...[...months, ...weekdays].map((label) => `      ${label}`),
    '    </g>',
    ...cells.map((square) => `    ${square}`),
    `    <text x="24" y="199" data-theme-fill="text" fill="${theme.text}" font-size="13" font-weight="600">${summary}</text>`,
    `    <text x="741" y="199" text-anchor="end" data-theme-fill="mutedText" fill="${theme.mutedText}" font-size="11">Less</text>`,
    ...legend.map((square) => `    ${square}`),
    `    <text x="830" y="199" data-theme-fill="mutedText" fill="${theme.mutedText}" font-size="11">More</text>`,
    '  </g>',
    '</svg>',
    '',
  ].join('\n');
}
