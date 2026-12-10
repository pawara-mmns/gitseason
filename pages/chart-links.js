export function normalizeUsername(username) {
  if (typeof username !== 'string' || username.length > 39 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(username)) {
    throw new Error('Enter a valid GitHub username.');
  }

  return username.toLowerCase();
}

export function chartPath(username) {
  return `charts/${normalizeUsername(username)}/auto.svg`;
}

export function chartMarkdown(username, url) {
  return `![GitHub contribution calendar for ${normalizeUsername(username)}](${url})`;
}

export async function hasPublishedChart(url, { request = fetch, signal } = {}) {
  const response = await request(url, { method: 'HEAD', cache: 'no-store', signal });
  if (response.status === 404) return false;
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/svg+xml')) {
    throw new Error('The published chart could not be checked.');
  }

  return true;
}
