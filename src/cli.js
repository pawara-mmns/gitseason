import { buildChart } from './build-chart.js';

try {
  const [username = 'pawara-mmns', ...extraArguments] = process.argv.slice(2);
  if (extraArguments.length > 0) {
    throw new Error('Usage: npm run build -- [github-username]');
  }

  const output = await buildChart({ username, token: process.env.GITHUB_TOKEN });
  console.log(`Generated ${output}`);
} catch (error) {
  console.error(`GitSeason: ${error.message}`);
  process.exitCode = 1;
}
