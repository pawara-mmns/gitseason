import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { chartMarkdown, chartPath, hasPublishedChart } from '../pages/chart-links.js';
import { buildSite } from '../src/build-site.js';
import { chartUrl, createIssueClient, listRegistrations, notifyRegistrations } from '../src/registrations.js';

const repository = 'pawara-mmns/gitseason';
const pagesUrl = 'https://pawara-mmns.github.io/gitseason';
const title = '[GitSeason] Register my chart';
const acceptance = 'Publish and automatically refresh a chart of my public GitHub contributions.';
const body = `### Publish my chart\n\n- [x] ${acceptance}`;
const label = { name: 'gitseason-published' };

function issue(number, login, overrides = {}) {
  return { number, title, body, state: 'open', user: { login, type: 'User' }, labels: [], ...overrides };
}

function graphCalendar(contributionCount) {
  return Response.json({
    data: {
      user: { contributionsCollection: { contributionCalendar: {
        totalContributions: contributionCount,
        weeks: [{ contributionDays: [{ date: '2026-12-10', contributionCount, contributionLevel: 'SECOND_QUARTILE' }] }],
      } } },
    },
  });
}

async function outputFolder(context) {
  const directory = await mkdtemp(join(tmpdir(), 'gitseason-registrations-'));
  context.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

test('paginates registrations and trusts only the author of an open, consenting issue', async () => {
  const pages = [];
  const request = async (url, options) => {
    const endpoint = new URL(url);
    assert.equal(endpoint.origin, 'https://api.github.com');
    assert.equal(endpoint.pathname, `/repos/${repository}/issues`);
    assert.equal(endpoint.searchParams.get('state'), 'open');
    assert.equal(options.headers.Authorization, 'Bearer workflow-token');
    const page = endpoint.searchParams.get('page');
    pages.push(page);

    if (page === '1') {
      return Response.json([
        issue(2, 'First-User', { body: `${body}\n\nTry this username instead: someone-else` }),
        issue(3, 'declined', { body: `- [ ] ${acceptance}` }),
        issue(4, 'closed', { state: 'closed' }),
        issue(5, 'pull-request', { pull_request: {} }),
        issue(6, 'not-a-user', { user: { login: 'not-a-user', type: 'Bot' } }),
        issue(7, '../outside'),
      ], { headers: { link: '<https://api.github.com/repositories/123/issues?page=2>; rel="next"' } });
    }

    return Response.json([
      issue(8, 'FIRST-user'),
      issue(9, 'Second-User', { body: `### Publish my chart\r\n\r\n- [X] ${acceptance}`, labels: [label] }),
      issue(10, 'unrelated', { title: 'Report an error' }),
    ]);
  };

  const client = createIssueClient({ repository, token: 'workflow-token', request });
  assert.deepEqual(await listRegistrations(client), [
    { username: 'first-user', number: 2, notified: false },
    { username: 'second-user', number: 9, notified: true },
  ]);
  assert.deepEqual(pages, ['1', '2']);

  const template = await readFile(new URL('../.github/ISSUE_TEMPLATE/register-chart.yml', import.meta.url), 'utf8');
  assert.ok(template.includes(title));
  assert.ok(template.includes(acceptance));
});

test('publishes the owner and registered charts, retains stale charts, and omits closed registrations', async (context) => {
  const outputDirectory = await outputFolder(context);
  const seen = [];
  const cachedChart = '<svg xmlns="http://www.w3.org/2000/svg"><title>Previous chart</title></svg>';
  const request = async (url, options) => {
    if (url === 'https://api.github.com/graphql') {
      const { login } = JSON.parse(options.body).variables;
      seen.push(login);
      if (login === 'pawara-mmns') {
        assert.equal(options.headers.Authorization, 'Bearer owner-only-token');
        return graphCalendar(21);
      }
      assert.equal(options.headers.Authorization, 'Bearer workflow-token');
      if (login === 'new-user') return graphCalendar(5);
      return new Response(null, { status: 503 });
    }

    assert.equal(options.headers, undefined);
    if (url === `${pagesUrl}/charts/previous-user/auto.svg`) {
      return new Response(cachedChart, { headers: { 'Content-Type': 'image/svg+xml' } });
    }
    assert.equal(url, `${pagesUrl}/charts/pending-user/auto.svg`);
    return new Response(null, { status: 404 });
  };

  const client = createIssueClient({
    repository,
    token: 'workflow-token',
    request: async () => Response.json([
      issue(1, 'pawara-mmns', { labels: [label] }),
      issue(2, 'New-User'),
      issue(3, 'previous-user', { labels: [label] }),
      issue(4, 'pending-user'),
      issue(5, 'closed-user', { state: 'closed' }),
    ]),
  });
  const receipts = await buildSite({
    registrations: await listRegistrations(client),
    outputDirectory,
    pagesUrl,
    request,
    token: 'workflow-token',
    ownerToken: 'owner-only-token',
  });

  assert.deepEqual(receipts, [{ username: 'new-user', number: 2 }]);
  assert.deepEqual(seen, ['pawara-mmns', 'new-user', 'previous-user', 'pending-user']);
  const charts = join(outputDirectory, 'charts');
  assert.deepEqual((await readdir(charts)).sort(), ['new-user', 'pawara-mmns', 'previous-user']);
  assert.match(await readFile(join(charts, 'pawara-mmns', 'auto.svg'), 'utf8'), /21 contributions/);
  assert.match(await readFile(join(charts, 'new-user', 'auto.svg'), 'utf8'), /5 contributions/);
  assert.equal(await readFile(join(charts, 'previous-user', 'auto.svg'), 'utf8'), cachedChart);
  assert.match(await readFile(join(outputDirectory, 'index.html'), 'utf8'), /template=register-chart\.yml/);
  for (const asset of ['app.js', 'chart-links.js', 'styles.css', 'theme-catalog.js', 'theme-preview.js']) {
    const expected = await readFile(new URL(`../pages/${asset}`, import.meta.url), 'utf8');
    assert.equal(await readFile(join(outputDirectory, asset), 'utf8'), expected);
  }
});

test('uses the same canonical SVG and Markdown links for the site and registration replies', () => {
  const username = 'Pawara-MMNS';
  const svgUrl = 'https://pawara-mmns.github.io/gitseason/charts/pawara-mmns/auto.svg';
  assert.equal(new URL(chartPath(username), `${pagesUrl}/`).href, svgUrl);
  assert.equal(new URL(chartPath(username), `${pagesUrl}/index.html`).href, svgUrl);
  assert.equal(chartUrl(pagesUrl, username), svgUrl);
  assert.equal(chartMarkdown(username, svgUrl), `![GitHub contribution calendar for pawara-mmns](${svgUrl})`);
  assert.throws(() => chartPath('../somewhere'), /valid GitHub username/);
});

test('offers registration for a missing SVG without treating a network or Pages error as a missing chart', async () => {
  const url = chartUrl(pagesUrl, 'registered-user');
  const controller = new AbortController();
  const available = await hasPublishedChart(url, {
    signal: controller.signal,
    request: async (requestedUrl, options) => {
      assert.equal(requestedUrl, url);
      assert.deepEqual(options, { method: 'HEAD', cache: 'no-store', signal: controller.signal });
      return new Response(null, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
    },
  });
  assert.equal(available, true);
  assert.equal(await hasPublishedChart(url, { request: async () => new Response(null, { status: 404 }) }), false);

  for (const response of [new Response(null, { status: 503 }), new Response('unexpected HTML')]) {
    await assert.rejects(hasPublishedChart(url, { request: async () => response }), /could not be checked/);
  }
});

test('delivers an SVG URL once and recovers if labeling failed after sending it', async () => {
  let labelsExist = false;
  let delivered = [];
  const comments = [];
  const calls = [];
  const request = async (url, { method, body: payload }) => {
    const path = new URL(url).pathname.replace(`/repos/${repository}`, '');
    calls.push(`${method} ${path}`);
    const data = payload && JSON.parse(payload);

    if (path === '/labels/gitseason-published') {
      return labelsExist ? Response.json(label) : new Response(null, { status: 404 });
    }
    if (path === '/labels' && method === 'POST') {
      labelsExist = true;
      return Response.json(label);
    }
    if (path === '/issues/2') return Response.json(issue(2, 'new-user', { labels: delivered }));
    if (path === '/issues/3') return Response.json(issue(3, 'closed-user', { state: 'closed' }));
    if (path === '/issues/2/comments' && method === 'GET') return Response.json(comments);
    if (path === '/issues/2/comments' && method === 'POST') {
      const expectedUrl = `${pagesUrl}/charts/new-user/auto.svg`;
      assert.ok(data.body.includes(`[Open your SVG chart](${expectedUrl})`));
      assert.ok(data.body.includes(`![GitHub contribution calendar for new-user](${expectedUrl})`));
      comments.push({ body: data.body, user: { login: 'github-actions[bot]' } });
      return Response.json(comments.at(-1));
    }
    if (path === '/issues/2/labels' && method === 'POST') {
      if (calls.filter((call) => call === 'POST /issues/2/labels').length === 1) {
        return new Response(null, { status: 503 });
      }
      delivered = data.labels.map((name) => ({ name }));
      return Response.json(delivered);
    }

    assert.fail(`Unexpected call to ${method} ${path}`);
  };

  const client = createIssueClient({ repository, token: 'workflow-token', request });
  const args = {
    client,
    pagesUrl,
    registrations: [{ username: 'new-user', number: 2 }, { username: 'closed-user', number: 3 }],
  };

  await assert.rejects(notifyRegistrations(args), /HTTP 503/);
  await notifyRegistrations(args);
  await notifyRegistrations(args);
  assert.equal(comments.length, 1);
  assert.deepEqual(delivered, [label]);
  assert.ok(calls.includes('GET /issues/3'));
});

test('stops before upload if a guest fails to build and Pages cannot safely recover the published chart', async (context) => {
  const outputDirectory = await outputFolder(context);
  const request = async (url, options) => {
    if (url !== 'https://api.github.com/graphql') return new Response(null, { status: 503 });
    const { login } = JSON.parse(options.body).variables;
    return login === 'pawara-mmns' ? graphCalendar(10) : new Response(null, { status: 503 });
  };

  await assert.rejects(buildSite({
    registrations: [{ username: 'previous-user', number: 3, notified: true }],
    outputDirectory,
    pagesUrl,
    token: 'workflow-token',
    request,
  }), /Leaving the current site in place/);
  await assert.rejects(readFile(join(outputDirectory, 'index.html'), 'utf8'), { code: 'ENOENT' });
});
