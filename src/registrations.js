import { normalizeUsername } from './contributions.js';

const apiOrigin = 'https://api.github.com';
const registrationTitle = '[GitSeason] Register my chart';
const consent = /^- \[[xX]\] Publish and automatically refresh a chart of my public GitHub contributions\.$/;
const publishedLabel = 'gitseason-published';
const receiptMarker = '<!-- gitseason:chart-ready -->';

export function createIssueClient({ repository, token, request = fetch }) {
  if (!/^[a-z0-9-]+\/[a-z0-9_.-]+$/i.test(repository ?? '') || !token?.trim()) {
    throw new Error('Set GITHUB_REPOSITORY and GITHUB_TOKEN to access registration issues.');
  }

  const base = `${apiOrigin}/repos/${repository}`;

  async function call(path, { method = 'GET', body, allowMissing = false } = {}) {
    let response;
    try {
      response = await request(`${base}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': 'GitSeason',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw new Error('Could not reach the GitHub Issues API.');
    }

    if (allowMissing && response.status === 404) return null;
    if (!response.ok) throw new Error(`GitHub Issues API returned HTTP ${response.status} for ${method} ${path}.`);
    return response;
  }

  async function* list(path) {
    const endpoint = new URL(path, apiOrigin);
    endpoint.searchParams.set('per_page', '100');

    for (let page = 1; ; page += 1) {
      endpoint.searchParams.set('page', page);
      const response = await call(`${endpoint.pathname}${endpoint.search}`);
      const items = await response.json();
      if (!Array.isArray(items)) throw new Error('GitHub Issues API returned an invalid list.');
      yield* items;
      if (!response.headers.get('link')?.includes('rel="next"')) break;
    }
  }

  return { call, list };
}

function registrationFromIssue(issue) {
  if (issue?.state !== 'open' || issue.pull_request || issue.user?.type !== 'User' ||
      issue.title !== registrationTitle || !Number.isSafeInteger(issue.number) || issue.number < 1 ||
      typeof issue.body !== 'string' || !issue.body.split(/\r?\n/).some((line) => consent.test(line.trim()))) {
    return null;
  }

  let username;
  try {
    username = normalizeUsername(issue.user.login);
  } catch {
    return null;
  }

  const notified = issue.labels?.some((label) => label.name === publishedLabel) ?? false;
  return { username, number: issue.number, notified };
}

export async function listRegistrations(client) {
  const registrations = new Map();

  for await (const issue of client.list('/issues?state=open&sort=created&direction=asc')) {
    const registration = registrationFromIssue(issue);
    if (!registration) continue;

    const existing = registrations.get(registration.username);
    if (!existing || registration.number < existing.number) {
      registrations.set(registration.username, registration);
    }
  }

  return [...registrations.values()];
}

export function chartUrl(pagesUrl, username) {
  const base = new URL(pagesUrl);
  if (base.protocol !== 'https:') throw new Error('The GitHub Pages URL must use HTTPS.');
  const login = normalizeUsername(username);
  return new URL(`charts/${login}/auto.svg`, `${base.href.replace(/\/$/, '')}/`).href;
}

export async function notifyRegistrations({ client, registrations, pagesUrl }) {
  if (registrations.length === 0) return;

  const label = await client.call(`/labels/${publishedLabel}`, { allowMissing: true });
  if (!label) {
    await client.call('/labels', {
      method: 'POST',
      body: { name: publishedLabel, color: '1a7f37', description: 'The GitSeason SVG link was delivered' },
    });
  }

  for (const { username, number } of registrations) {
    if (!Number.isSafeInteger(number) || number < 1) throw new Error('Invalid registration issue number.');
    const response = await client.call(`/issues/${number}`, { allowMissing: true });
    if (!response) continue;

    const current = registrationFromIssue(await response.json());
    if (!current || current.username !== username || current.notified) continue;

    let alreadyReplied = false;
    for await (const comment of client.list(`/issues/${number}/comments`)) {
      if (comment.user?.login === 'github-actions[bot]' && comment.body?.startsWith(receiptMarker)) {
        alreadyReplied = true;
        break;
      }
    }

    if (!alreadyReplied) {
      const url = chartUrl(pagesUrl, username);
      const body = [
        receiptMarker,
        'Your GitSeason chart is live. [Open your SVG chart](' + url + ').',
        '',
        'Copy this into your profile README to embed it.',
        '',
        '```md',
        `![GitHub contribution calendar for ${username}](${url})`,
        '```',
        '',
        'Keep this registration open for automatic updates. Close it to remove the chart after the next successful deployment.',
      ].join('\n');
      await client.call(`/issues/${number}/comments`, { method: 'POST', body: { body } });
    }

    await client.call(`/issues/${number}/labels`, { method: 'POST', body: { labels: [publishedLabel] } });
  }
}
