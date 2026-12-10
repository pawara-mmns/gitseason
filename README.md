# GitSeason

GitSeason turns your GitHub contribution calendar into a seasonal SVG for your profile README. Charts refresh automatically and keep the same URL when the theme changes. GitSeason runs entirely on GitHub and is free to use.

[Preview a chart](https://pawara-mmns.github.io/gitseason/) · [Register your chart](https://github.com/pawara-mmns/gitseason/issues/new?template=register-chart.yml) · [Contributing guide](CONTRIBUTING.md)

[![GitHub contribution calendar for pawara-mmns](https://pawara-mmns.github.io/gitseason/charts/pawara-mmns/auto.svg)](https://pawara-mmns.github.io/gitseason/)

## Add a chart to your GitHub profile

1. Enter your username on the GitSeason site and select **Preview chart**.
2. If a chart is available, select **Copy Markdown** and paste it into your profile README. **Open SVG** opens the image directly.
3. If your chart is missing, select **Open registration form**. Sign in as the account you want to register, keep the prefilled title, check the consent box, and submit. GitSeason posts your SVG link and Markdown in the issue after deployment.

Use **Preview theme** to try any of the seven themes on a published chart. The copied Markdown continues to use the automatic chart, which switches with the season.

One open registration per account is enough. Keep the issue open for updates. Closing it removes your chart after the next successful deployment unless you have another open registration. The example `pawara-mmns` chart is built in and stays published.

## Chart URLs and updates

Your SVG lives at `https://pawara-mmns.github.io/gitseason/charts/<username>/auto.svg`, where `<username>` is your lowercase GitHub username. The Markdown for the example above looks like this.

```md
![GitHub contribution calendar for pawara-mmns](https://pawara-mmns.github.io/gitseason/charts/pawara-mmns/auto.svg)
```

GitHub Actions refreshes charts every six hours. Opening, reopening, or closing a registration also queues a refresh. If your profile shows an older chart, open the SVG directly to see the published version while GitHub refreshes its image cache. [GitHub image caching](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-anonymized-urls#an-image-that-changed-recently-is-not-updating)

## Seasonal themes

Each build picks a theme using the current UTC date. The date ranges are inclusive and repeat every year.

| Theme | Dates |
| --- | --- |
| New Year | January 1–7 |
| Valentine’s Day | February 8–14 |
| Spring | March 20–April 30 |
| Summer | June 1–August 31 |
| Halloween | October 25–31 |
| Christmas | December 1–26 |
| Classic | All other dates |

The next successful build after a date boundary publishes the automatic theme. The [theme schedule](src/themes.js) sets the dates in UTC. The [shared theme catalog](pages/theme-catalog.js) defines the palettes and icons used in both the preview and the published chart.

## Develop GitSeason

GitSeason uses Node.js 24 or later and has zero npm dependencies. Run `npm test` from the repository root. The tests simulate GitHub responses and run without credentials. See the [contributing guide](CONTRIBUTING.md) for local chart generation, project structure, and deployment details.

## License

GitSeason is released under the [MIT License](LICENSE).
