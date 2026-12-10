import { classicTheme } from './themes.js';

const dayInMilliseconds = 86_400_000;
const numberFormat = new Intl.NumberFormat('en-US');
const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
const weekdayLabels = ['Sun', '', 'Tue', '', 'Thu', '', 'Sat'];

const plotLeft = 56;
const plotTop = 70;
const cellSize = 11;
const stride = 15;

function cell(x, y, fill, title) {
  const rect = `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="3" fill="${fill}"`;
  return title ? `${rect}><title>${title}</title></rect>` : `${rect}/>`;
}

export function renderSvg({ username, total, days }, theme = classicTheme) {
  const firstDay = days[0];
  const lastDay = days.at(-1);
  const weekStart = firstDay.timestamp - new Date(firstDay.timestamp).getUTCDay() * dayInMilliseconds;
  const summary = `${numberFormat.format(total)} ${total === 1 ? 'contribution' : 'contributions'}`;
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
    return cell(x, y, theme.levels[level], title);
  });

  const weekdays = weekdayLabels.flatMap((label, index) => label
    ? [`<text x="24" y="${plotTop + index * stride + 9}">${label}</text>`]
    : []);
  const months = monthLabels.map(({ month, x }) => `<text x="${x}" y="62">${month}</text>`);
  const legend = theme.levels.map((color, index) => cell(750 + index * stride, 189, color));

  // The fetcher validates the handle, dates, and numbers before they reach XML.
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" width="888" height="220" viewBox="0 0 888 220" role="img" aria-labelledby="title description">',
    `  <title id="title">GitHub contribution calendar for @${username}</title>`,
    `  <desc id="description">${summary} from ${firstDay.date} to ${lastDay.date}. Columns are weeks and rows are days, starting on Sunday. ${theme.name} theme.</desc>`,
    `  <rect x="0.5" y="0.5" width="887" height="219" rx="16" fill="${theme.background}" stroke="${theme.border}"/>`,
    '  <g font-family="system-ui, sans-serif">',
    `    <text x="24" y="35" fill="${theme.text}" font-size="21" font-weight="700">@${username}</text>`,
    `    <text x="864" y="35" text-anchor="end" fill="${theme.accent}" font-size="14" font-weight="700">GitSeason · ${theme.name}</text>`,
    `    <g fill="${theme.mutedText}" font-size="11">`,
    ...[...months, ...weekdays].map((label) => `      ${label}`),
    '    </g>',
    ...cells.map((square) => `    ${square}`),
    `    <text x="24" y="199" fill="${theme.text}" font-size="13" font-weight="600">${summary}</text>`,
    `    <text x="741" y="199" text-anchor="end" fill="${theme.mutedText}" font-size="11">Less</text>`,
    ...legend.map((square) => `    ${square}`),
    `    <text x="830" y="199" fill="${theme.mutedText}" font-size="11">More</text>`,
    '  </g>',
    '</svg>',
    '',
  ].join('\n');
}
