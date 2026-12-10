import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { buildChart } from '../src/build-chart.js';
import { contributionLevels, fetchContributions } from '../src/contributions.js';
import { renderSvg } from '../src/render-svg.js';
import { themeForDate } from '../src/themes.js';

const token = 'test-token';
const username = 'pawara-mmns';

function githubResponse(...weeks) {
  const totalContributions = weeks.flat().reduce((total, day) => total + day.contributionCount, 0);
  return Response.json({
    data: {
      user: {
        contributionsCollection: {
          contributionCalendar: {
            totalContributions,
            weeks: weeks.map((contributionDays) => ({ contributionDays })),
          },
        },
      },
    },
  });
}

function day(date, contributionCount, level) {
  return { date, contributionCount, contributionLevel: contributionLevels[level] };
}

test('queries the calendar with an authenticated request and a login variable', async () => {
  const calendar = await fetchContributions('Pawara-MMNS', {
    token,
    request: async (url, options) => {
      assert.equal(url, 'https://api.github.com/graphql');
      assert.equal(options.method, 'POST');
      assert.equal(options.headers.Authorization, `Bearer ${token}`);
      assert.equal(options.redirect, 'error');
      assert.ok(options.signal instanceof AbortSignal);

      const body = JSON.parse(options.body);
      assert.deepEqual(body.variables, { login: username });
      assert.match(body.query, /user\(login: \$login\)/);
      assert.match(body.query, /contributionsCollection\s*\{\s*contributionCalendar/);

      return githubResponse([day('2025-01-01', 9, 4), day('2024-12-31', 0, 0)]);
    },
  });

  assert.equal(calendar.username, username);
  assert.equal(calendar.total, 9);
  assert.deepEqual(calendar.days, [
    { date: '2024-12-31', timestamp: Date.UTC(2024, 11, 31), count: 0, level: 0 },
    { date: '2025-01-01', timestamp: Date.UTC(2025, 0, 1), count: 9, level: 4 },
  ]);
});

test('rejects an unsafe login and a missing token before calling GitHub', async () => {
  const request = async () => assert.fail('Should not attempt a network request');
  await assert.rejects(fetchContributions('../outside', { token, request }), /valid GitHub username/);
  await assert.rejects(fetchContributions(`${username}\n`, { token, request }), /valid GitHub username/);
  await assert.rejects(fetchContributions(username, { request }), /Set GITHUB_TOKEN/);
});

test('handles HTTP errors, GraphQL errors, and unknown users without exposing response details', async () => {
  const cases = [
    [new Response(token, { status: 401 }), /HTTP 401/],
    [new Response(token), /unreadable response/],
    [Response.json({ errors: [{ message: token }] }), /GraphQL reported an error/],
    [Response.json({ data: { user: null }, errors: [{ type: 'NOT_FOUND', message: token }] }), /was not found/],
  ];

  for (const [response, message] of cases) {
    await assert.rejects(fetchContributions(username, { token, request: async () => response }), (error) => {
      assert.match(error.message, message);
      assert.ok(!error.message.includes(token));
      return true;
    });
  }
});

test('rejects empty, invalid, and duplicate contribution dates', async () => {
  for (const week of [
    [],
    [day('2025-02-30', 1, 1)],
    [day('2025-02-28', 1, 1), day('2025-02-28', 1, 1)],
  ]) {
    await assert.rejects(fetchContributions(username, {
      token,
      request: async () => githubResponse(week),
    }), /invalid contribution (day|date range)/);
  }
});

test('renders a partial week and leaves missing dates blank across the year boundary', async () => {
  const calendar = await fetchContributions(username, {
    token,
    request: async () => githubResponse(
      [day('2024-12-31', 0, 0), day('2025-01-01', 9, 4)],
      [day('2025-01-05', 1, 1)],
    ),
  });
  const svg = renderSvg(calendar);

  assert.match(svg, /<title id="title">GitHub contribution calendar for @pawara-mmns<\/title>/);
  assert.match(svg, /10 contributions from 2024-12-31 to 2025-01-05/);
  assert.match(svg, /x="56" y="100"[^>]+><title>2024-12-31 · 0 contributions/);
  assert.match(svg, /x="56" y="115"[^>]+fill="#71e0a4"><title>2025-01-01 · 9 contributions/);
  assert.match(svg, /x="71" y="70"[^>]+><title>2025-01-05 · 1 contribution/);
  assert.ok(!svg.includes('2025-01-02'));
});

test('fits 54 calendar columns including a leap day', async () => {
  const dates = Array.from({ length: 367 }, (_, index) => {
    const date = new Date(Date.UTC(2023, 11, 30 + index)).toISOString().slice(0, 10);
    return day(date, 0, 0);
  });
  const calendar = await fetchContributions(username, {
    token,
    request: async () => githubResponse(dates),
  });
  const svg = renderSvg(calendar);

  assert.equal((svg.match(/<title>\d{4}-\d{2}-\d{2}/g) ?? []).length, 367);
  assert.match(svg, /2024-02-29 · 0 contributions/);
  assert.match(svg, /x="851" y="85"[^>]+><title>2024-12-30 · 0 contributions/);
});

test('renders GitHub’s calendar when it pads the first week back to Sunday', async () => {
  const dates = Array.from({ length: 369 }, (_, index) => {
    const date = new Date(Date.UTC(2025, 11, 7 + index)).toISOString().slice(0, 10);
    return day(date, 1, 1);
  });
  const weeks = [];
  for (let index = 0; index < dates.length; index += 7) {
    weeks.push(dates.slice(index, index + 7));
  }

  const calendar = await fetchContributions(username, {
    token,
    request: async () => githubResponse(...weeks),
  });
  const svg = renderSvg(calendar);

  assert.match(svg, /369 contributions from 2025-12-07 to 2026-12-10/);
  assert.match(svg, /x="56" y="70"[^>]+><title>2025-12-07 · 1 contribution/);
  assert.match(svg, /x="836" y="130"[^>]+><title>2026-12-10 · 1 contribution/);
});

test('builds to the stable path and preserves the last chart if refresh fails', async (context) => {
  const outputDirectory = await mkdtemp(join(tmpdir(), 'gitseason-test-'));
  context.after(() => rm(outputDirectory, { recursive: true, force: true }));
  const options = { username, token, outputDirectory };
  const output = await buildChart({
    ...options,
    request: async () => githubResponse([day('2025-01-01', 7, 2)]),
  });

  const directory = join(outputDirectory, 'charts', username);
  assert.equal(output, join(directory, 'auto.svg'));
  assert.match(await readFile(output, 'utf8'), /7 contributions/);

  await buildChart({
    ...options,
    request: async () => githubResponse([day('2025-01-01', 12, 3)]),
  });
  const previous = await readFile(output, 'utf8');
  assert.match(previous, /12 contributions/);

  await assert.rejects(buildChart({
    ...options,
    request: async () => new Response('Service unavailable', { status: 503 }),
  }), /HTTP 503/);
  assert.equal(await readFile(output, 'utf8'), previous);
  assert.deepEqual(await readdir(directory), ['auto.svg']);
  assert.ok(!previous.includes(token));
});

test('selects seasonal themes at inclusive UTC boundaries each year', () => {
  const expected = [
    ['2026-10-24T23:59:59Z', 'Classic'],
    ['2026-10-25T00:00:00Z', 'Halloween'],
    ['2026-10-31T23:59:59Z', 'Halloween'],
    ['2026-11-01T00:00:00Z', 'Classic'],
    ['2026-11-30T23:59:59Z', 'Classic'],
    ['2026-12-01T00:00:00Z', 'Christmas'],
    ['2026-12-26T23:59:59Z', 'Christmas'],
    ['2026-12-27T00:00:00Z', 'Classic'],
    ['2027-01-01T05:29:59+05:30', 'Classic'],
    ['2027-01-01T05:30:00+05:30', 'New Year'],
    ['2027-01-07T23:59:59Z', 'New Year'],
    ['2027-01-08T00:00:00Z', 'Classic'],
    ['2027-02-07T23:59:59Z', 'Classic'],
    ['2027-02-08T00:00:00Z', 'Valentine’s Day'],
    ['2027-02-14T23:59:59Z', 'Valentine’s Day'],
    ['2027-02-15T00:00:00Z', 'Classic'],
    ['2027-03-19T23:59:59Z', 'Classic'],
    ['2027-03-20T00:00:00Z', 'Spring'],
    ['2027-04-30T23:59:59Z', 'Spring'],
    ['2027-05-01T00:00:00Z', 'Classic'],
    ['2027-05-31T23:59:59Z', 'Classic'],
    ['2027-06-01T00:00:00Z', 'Summer'],
    ['2027-08-31T23:59:59Z', 'Summer'],
    ['2027-09-01T00:00:00Z', 'Classic'],
    ['2027-10-25T00:00:00Z', 'Halloween'],
    ['2027-12-01T00:00:00Z', 'Christmas'],
  ];

  for (const [timestamp, name] of expected) {
    assert.equal(themeForDate(new Date(timestamp)).name, name, timestamp);
  }
});

test('refreshes the same SVG with the selected theme colors and legend', async (context) => {
  const outputDirectory = await mkdtemp(join(tmpdir(), 'gitseason-themes-'));
  context.after(() => rm(outputDirectory, { recursive: true, force: true }));
  const directory = join(outputDirectory, 'charts', username);
  const expected = [
    ['2026-10-31', 'Halloween', '#eb792f'],
    ['2026-12-10', 'Christmas', '#e66a68'],
    ['2027-01-05', 'New Year', '#e8b757'],
    ['2027-02-14', 'Valentine’s Day', '#ed7098'],
    ['2027-02-15', 'Classic', '#36b37e'],
    ['2027-04-02', 'Spring', '#8acf70'],
    ['2027-07-15', 'Summer', '#f99857'],
  ];

  for (const [date, name, color] of expected) {
    const path = await buildChart({
      username,
      token,
      outputDirectory,
      date: new Date(`${date}T12:00:00Z`),
      request: async () => githubResponse([day('2026-10-31', 5, 3)]),
    });
    assert.equal(path, join(directory, 'auto.svg'));

    const svg = await readFile(path, 'utf8');
    assert.ok(svg.includes(`${name} theme.`));
    assert.ok(svg.includes(`GitSeason · ${name}`));
    assert.match(svg, /viewBox="0 0 888 220"/);
    assert.match(svg, /data-gitseason-theme="1"/);
    assert.match(svg, /<linearGradient id="card-background"/);
    assert.match(svg, /<path d="[^"]+"[^>]+aria-hidden="true"\/>/);
    assert.match(svg, /data-theme-label=""/);
    assert.match(svg, /data-theme-icon=""/);
    assert.ok(svg.includes(`fill="${color}"><title>2026-10-31 · 5 contributions`));
    assert.match(svg, new RegExp(`x="795" y="189"[^>]+data-level="3" fill="${color}"/>`));
  }

  assert.deepEqual(await readdir(directory), ['auto.svg']);
});
