# Contributing to GitSeason

## Report a bug or suggest a change

Check [open issues](https://github.com/pawara-mmns/gitseason/issues) for an existing report. For a bug, include the chart or page URL, steps to reproduce it, and the result you expected. If an Actions run failed, include a link to the run and the failing step. Keep tokens and private repository details out of public reports.

Use the [registration form](https://github.com/pawara-mmns/gitseason/issues/new?template=register-chart.yml) when you want GitSeason to publish your own chart.

## Set up a local checkout

Fork the [GitSeason repository](https://github.com/pawara-mmns/gitseason), clone your fork, and create a feature branch. Use Node.js 24 or later. The test suite uses Node's built-in test runner and fetches no live contribution data.

```sh
npm test
```

For a live chart build, use a GitHub token limited to public read access. Put `GITHUB_TOKEN` in a local `.env` file, which Git ignores, and run the following command. [GitHub GraphQL authentication](https://docs.github.com/en/graphql/guides/forming-calls-with-graphql#authenticating-with-graphql)

```sh
node --env-file=.env src/cli.js pawara-mmns
```

Open `dist/charts/pawara-mmns/auto.svg` to inspect the result. You can pass a different public GitHub username as the last argument. If `GITHUB_TOKEN` is already set in your environment, `npm run build -- pawara-mmns` runs the same build.

## Find the relevant code

| Path | Purpose |
| --- | --- |
| [`src/`](src/) | GraphQL client, SVG renderer, theme selection, registration, and site build |
| [`pages/`](pages/) | Static username preview, Markdown copy, and registration link |
| [`test/`](test/) | Calendar, theme, registration, and chart URL tests |
| [`.github/workflows/publish.yml`](.github/workflows/publish.yml) | Chart refresh, Pages deployment, and registration replies |

## Submit a pull request

- Run `npm test` before opening the pull request. Add a focused regression test when changing behavior the current suite does not cover.
- Describe the change and how you verified it. For chart or web changes, include a screenshot or example SVG so reviewers can check the result.
- Preserve `charts/<username>/auto.svg` and the lowercase username convention so existing README embeds keep working.

## Maintain the hosted site

The live site publishes from [Publish GitSeason chart](https://github.com/pawara-mmns/gitseason/actions/workflows/publish.yml) on the default branch. In **Settings → Pages**, select **GitHub Actions** as the source. To publish on demand, run the workflow and check both the `build` and `deploy` jobs. The `notify` job replies to new registrations after the deployment succeeds. [GitHub Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

The scheduled runs start at `00:17`, `06:17`, `12:17`, and `18:17` UTC. A failed build leaves the prior deployment online. When a registered user's GraphQL request fails, GitSeason keeps their last published SVG when it can retrieve it. GitHub may delay scheduled runs or disable them after 60 days without repository activity. [Scheduled workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)

The built-in Actions token handles the standard workflow. If the built-in token can't fetch the project owner's calendar, set a fine-grained token with public repositories read-only access as the repository Actions secret `GITSEASON_TOKEN`. Guest charts continue to use the built-in token. [GitHub Actions secrets](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions)
