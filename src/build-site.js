import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildChart } from './build-chart.js';
import { chartUrl } from './registrations.js';

const owner = 'pawara-mmns';

async function retainPreviousChart({ username, pagesUrl, outputDirectory, request }) {
  const previous = await request(chartUrl(pagesUrl, username), {
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
  });
  if (previous.status === 404) return false;
  if (!previous.ok || !previous.headers.get('content-type')?.startsWith('image/svg+xml')) {
    throw new Error(`Could not retrieve the published SVG for ${username}. Leaving the current site in place.`);
  }

  const svg = await previous.text();
  if (!svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')) {
    throw new Error(`The published SVG for ${username} was unreadable. Leaving the current site in place.`);
  }

  const directory = join(outputDirectory, 'charts', username);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, 'auto.svg'), svg, 'utf8');
  return true;
}

export async function buildSite({ registrations, outputDirectory, pagesUrl, token, ownerToken = token, request = fetch }) {
  const date = new Date();
  const buildOptions = { date, outputDirectory, request };
  await buildChart({ ...buildOptions, username: owner, token: ownerToken });

  const receipts = [];
  for (const { username, number, notified } of registrations) {
    if (username !== owner) {
      try {
        await buildChart({ ...buildOptions, username, token });
      } catch (error) {
        console.warn(`Could not refresh ${username}: ${error.message}`);
        const retained = await retainPreviousChart({ username, pagesUrl, outputDirectory, request });
        if (!retained) continue;
      }
    }

    if (!notified) receipts.push({ username, number });
  }

  await copyFile(new URL('../pages/index.html', import.meta.url), join(outputDirectory, 'index.html'));
  return receipts;
}
