const endpoint = 'https://api.github.com/graphql';
const dayInMilliseconds = 86_400_000;

const query = `
  query ContributionCalendar($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

export const contributionLevels = Object.freeze([
  'NONE',
  'FIRST_QUARTILE',
  'SECOND_QUARTILE',
  'THIRD_QUARTILE',
  'FOURTH_QUARTILE',
]);

export function normalizeUsername(username) {
  if (typeof username !== 'string' || username.length > 39 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(username)) {
    throw new Error('Enter a valid GitHub username.');
  }

  return username.toLowerCase();
}

export async function fetchContributions(username, { token, request = fetch } = {}) {
  const login = normalizeUsername(username);
  if (typeof token !== 'string' || !token.trim()) {
    throw new Error('Set GITHUB_TOKEN to an authenticated GitHub token.');
  }

  let response;
  try {
    response = await request(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token.trim()}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'User-Agent': 'GitSeason',
      },
      body: JSON.stringify({ query, variables: { login } }),
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new Error('Could not reach GitHub GraphQL. Check the connection and try again.');
  }

  if (!response.ok) {
    throw new Error(`GitHub GraphQL returned HTTP ${response.status}.`);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('GitHub GraphQL returned an unreadable response.');
  }

  if (payload?.errors?.length) {
    if (Array.isArray(payload.errors) &&
        payload.errors.some((error) => error?.type === 'NOT_FOUND') && !payload.data?.user) {
      throw new Error(`GitHub user "${login}" was not found.`);
    }
    throw new Error('GitHub GraphQL reported an error. Check token access and API limits.');
  }
  if (payload?.data?.user === null) {
    throw new Error(`GitHub user "${login}" was not found.`);
  }

  const calendar = payload?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!Number.isInteger(calendar?.totalContributions) || calendar.totalContributions < 0 ||
      !Array.isArray(calendar.weeks) ||
      calendar.weeks.some((week) => !Array.isArray(week?.contributionDays))) {
    throw new Error('GitHub GraphQL returned an invalid contribution calendar.');
  }

  const days = calendar.weeks.flatMap((week) => week.contributionDays).map((day) => {
    const date = typeof day?.date === 'string' ? new Date(`${day.date}T00:00:00Z`) : null;
    const timestamp = date?.getTime();
    const level = contributionLevels.indexOf(day?.contributionLevel);
    if (!Number.isFinite(timestamp) || date.toISOString().slice(0, 10) !== day.date ||
        !Number.isInteger(day.contributionCount) || day.contributionCount < 0 || level < 0) {
      throw new Error('GitHub GraphQL returned an invalid contribution day.');
    }

    return { date: day.date, timestamp, count: day.contributionCount, level };
  }).sort((first, second) => first.timestamp - second.timestamp);

  if (days.length === 0) {
    throw new Error('GitHub GraphQL returned an invalid contribution date range with no calendar days.');
  }

  const firstDay = days[0];
  const lastDay = days.at(-1);
  // GitHub can extend the default calendar backward to fill its first week.
  const leadingDays = new Date(firstDay.timestamp).getUTCDay() === 0 ? 6 : 0;
  if (lastDay.timestamp - firstDay.timestamp > (366 + leadingDays) * dayInMilliseconds) {
    throw new Error(`GitHub GraphQL returned an invalid contribution date range from ${firstDay.date} to ${lastDay.date}.`);
  }
  if (days.some((day, index) => index > 0 && day.timestamp === days[index - 1].timestamp)) {
    throw new Error('GitHub GraphQL returned an invalid contribution date range with duplicate dates.');
  }

  return { username: login, total: calendar.totalContributions, days };
}
