# Weekshift

Find a weekly meeting time that holds up through daylight-saving changes. The organizer keeps one local start throughout the series.

![Five London and New York Mondays with three conflicts highlighted](docs/timeline.png)

## Walkthrough

Open the synthetic [March fixture](src/sample.ts). At 14:00 London, Sam starts at 10:00 in New York on 9, 16 and 23 March 2026, just as work ends. Expand the conflict details, preview 13:30 and apply it. All five meetings fit at 08:30 or 09:30 New York time. Copy the summary, then undo the change.

## Local setup

Use Node 26 LTS (tested with 26.13.1) and npm 11. From this directory run

```sh
npm ci
npx playwright install chromium firefox
npm run dev
```

Open the printed URL under `/weekshift/`. For the production preview run `npm run build` followed by `npm run preview`.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Playwright starts a loopback server and uses one worker. Browser tests use Chromium and Firefox, check request URLs, exercise the sample, and run selected axe accessibility rules. Keyboard and assistive technology review complement automated checks. CI repeats unit tests under UTC and America/Los_Angeles.

## Design

```mermaid
flowchart LR
  A[Schedule editor] --> B[Dedicated worker]
  B --> C[Temporal conversions]
  C --> D[Series scoring]
  D --> E[Timeline and alternatives]
  E --> F[Text summary]
```

[Scheduling logic](src/plan.ts) adds calendar weeks before resolving each start with disambiguation set to reject. Elapsed minutes determine the end instant. Local work boundaries are cached by person and date for one calculation. A missing or repeated boundary counts as a conflict for review and excludes the candidate.

Rank all 96 starts by person conflicts, maximum conflicts for a single person, absolute wall-clock distance, then earlier time. Show up to three choices that improve the first two criteria lexicographically. Fairness can favor a more distant start. With S starts, W weeks and P people, scoring takes O(SWP + S log S) time including sorting and O(SWP) worst-case space for improving series.

Two to eight people, 2–26 weeks, 15–120 minutes in 15-minute increments. One daytime work window on selected weekdays. Local midnight crossings fail. Browser time-zone data governs future conversions. No calendar integration.

See [Temporal time-zone resolution](https://tc39.es/proposal-temporal/docs/plaindatetime.html) and the [Temporal polyfill](https://github.com/js-temporal/temporal-polyfill).

## Privacy and delivery

Inputs stay in memory. Editing cancels prior work. Refresh clears the session. Copying places the selected schedule on your system clipboard. Runtime code and workers are served locally from the build.

Pushes and pull requests run checks. For a separately authorized release, select GitHub Actions as the Pages source, then manually run the workflow on main with deploy selected. The [Vite base path](https://vite.dev/guide/build) matches the repository name. See [GitHub Pages configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## License

MIT proposed, pending owner approval before public release.
