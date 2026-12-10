import { appendFile, mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { buildSite } from './build-site.js';
import { createIssueClient, listRegistrations, notifyRegistrations } from './registrations.js';

try {
  const [command] = process.argv.slice(2);
  const token = process.env.GITHUB_TOKEN;
  const pagesUrl = process.env.PAGES_URL;
  const client = createIssueClient({ repository: process.env.GITHUB_REPOSITORY, token });

  if (command === 'build') {
    const registrations = await listRegistrations(client);
    const outputDirectory = await mkdtemp(join(process.env.RUNNER_TEMP, 'gitseason-'));
    const ownerToken = process.env.GITSEASON_TOKEN || token;
    const receipts = await buildSite({ registrations, outputDirectory, pagesUrl, token, ownerToken });
    await appendFile(process.env.GITHUB_OUTPUT, `site=${outputDirectory}\nreceipts=${JSON.stringify(receipts)}\n`);
    console.log(`Built GitSeason Pages with ${registrations.length} active registrations.`);
  } else if (command === 'notify') {
    const registrations = JSON.parse(process.env.GITSEASON_RECEIPTS);
    await notifyRegistrations({ client, registrations, pagesUrl });
  } else {
    throw new Error('Expected a build or notify command.');
  }
} catch (error) {
  console.error(`GitSeason: ${error.message}`);
  process.exitCode = 1;
}
