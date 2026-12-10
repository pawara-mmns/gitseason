# GitSeason

GitSeason turns a GitHub user's past year of contribution activity into an SVG. Node.js fetches the calendar from GitHub GraphQL and renders a heatmap. GitHub Actions regenerates the files and deploys them directly to GitHub Pages. The project uses only GitHub services and has zero npm dependencies. GitHub Free includes Pages and standard hosted runners for public repositories. [Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage)

## Preview and copy Markdown

On the [GitSeason site](https://pawara-mmns.github.io/gitseason/), enter your GitHub username and select **Preview chart**. If your chart is available, use **Copy Markdown** to embed it in your profile README or **Open SVG** to view the chart on its own. If your chart is still missing, use **Open registration form** or check your existing registration issue for its status.

## Register your chart

1. Sign in to GitHub and open the [GitSeason registration form](https://github.com/pawara-mmns/gitseason/issues/new?template=register-chart.yml).
2. Keep the prefilled title, check the consent box, and submit. GitSeason uses the account that opens the issue. One open registration per account is enough.
3. The workflow posts your SVG link and README Markdown in the issue after publishing. Your URL follows `https://pawara-mmns.github.io/gitseason/charts/<username>/auto.svg`, with your GitHub username in lowercase.

Keep the registration issue open to refresh your chart automatically. Closing your registration removes it in the next successful deployment unless you have another open registration. `pawara-mmns` is the project's built-in chart and is generated on every run.

## Run locally

Use Node.js 24 or later. The test suite supplies its own GraphQL responses.

```sh
npm test
```

For a live build, use a GitHub token limited to public read access. With Node.js 24, `node --env-file` can read a local `.env` file that is already ignored by Git. Set `GITHUB_TOKEN` in that file, keep it outside version control, and run:

```sh
node --env-file=.env src/cli.js
```

If `GITHUB_TOKEN` is already set in the current environment, run `npm run build`. The username defaults to `pawara-mmns`. To generate a different public user's chart locally, run `npm run build -- username`.

Open `dist/charts/pawara-mmns/auto.svg` after a successful build. A failed fetch leaves the previous local chart in place. The SVG contains the login, dates, and contribution counts returned by GitHub. Use a public-read token for any build you intend to publish. [GitHub GraphQL authentication](https://docs.github.com/en/graphql/guides/forming-calls-with-graphql#authenticating-with-graphql)

## Publish to GitHub Pages

1. Create a new **public** repository named `gitseason` under `pawara-mmns`. Start with an empty repository. From this project's directory, push the source to its default branch.

   ```sh
   git init -b main
   git add .
   git commit -m "Build GitSeason contribution chart"
   git remote add origin https://github.com/pawara-mmns/gitseason.git
   git push -u origin main
   ```

2. In the new repository, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**. [Configure a Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
3. Open **Actions → Publish GitSeason chart → Run workflow** on the default branch. Wait for both `build` and `deploy` to succeed, then open the chart URL below.
4. If GitHub GraphQL denies access to the calendar with the built-in Actions token, add a fine-grained personal access token with **Public repositories (read-only)** access under **Settings → Secrets and variables → Actions → New repository secret**. Name the secret `GITSEASON_TOKEN` and rerun the workflow. The override is passed only to the chart-generation step. [Managing personal access tokens](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens) · [Using secrets in Actions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions)

The workflow runs at `00:17`, `06:17`, `12:17`, and `18:17` UTC on the default branch. Opening, reopening, or closing a registration also triggers a refresh. Each run tests the code, reads open registration issues, and uploads and deploys a fresh Pages artifact in the same workflow. A separate job replies to new registrations after the deployment succeeds. A failed build leaves the prior deployment online. If GitHub GraphQL fails for a registered user, the build keeps their last published SVG when available and retries the data fetch on the next run. GitHub may delay scheduled runs or disable them after 60 days without repository activity. [Custom Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [Scheduled workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)

## Seasonal themes

Each build picks a theme using the current UTC date. The date ranges are inclusive and repeat every year.

| Theme | Dates |
| --- | --- |
| New Year | January 1–7 |
| Halloween | October 25–31 |
| Christmas | December 1–26 |
| Classic | All other dates |

The first successful run after a boundary publishes the new theme at the same SVG URL. Edit [src/themes.js](src/themes.js) to change the dates or palettes.

## Chart URL

After the first successful deployment, open the [Pages preview](https://pawara-mmns.github.io/gitseason/) or the [direct SVG](https://pawara-mmns.github.io/gitseason/charts/pawara-mmns/auto.svg). Each deployment refreshes the same URLs. GitHub's image cache can delay the refresh in an embedded README.

Copy this Markdown into a README when you're ready to embed the chart.

```md
![GitHub contribution calendar for pawara-mmns](https://pawara-mmns.github.io/gitseason/charts/pawara-mmns/auto.svg)
```

GitSeason is released under the [MIT License](LICENSE).
