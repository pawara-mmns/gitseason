import { randomUUID } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fetchContributions } from './contributions.js';
import { renderSvg } from './render-svg.js';
import { themeForDate } from './themes.js';

export async function buildChart({ username, token, request, outputDirectory = 'dist', date = new Date() }) {
  const calendar = await fetchContributions(username, { token, request });
  const svg = renderSvg(calendar, themeForDate(date));
  const directory = join(outputDirectory, 'charts', calendar.username);
  const output = join(directory, 'auto.svg');
  const temporaryFile = join(directory, `.auto-${randomUUID()}.tmp`);

  await mkdir(directory, { recursive: true });
  try {
    await writeFile(temporaryFile, svg, { encoding: 'utf8', flag: 'wx' });
    await rename(temporaryFile, output);
  } finally {
    await rm(temporaryFile, { force: true });
  }

  return output;
}
