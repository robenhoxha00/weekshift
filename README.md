# Weekshift

A 14:00 London meeting starts at 09:00 in New York on March 2, 2026. A week later it starts at 10:00. Weekshift checks every meeting against each person's work hours and suggests a time that fits more of the series.

[Open the live demo](https://robenhoxha00.github.io/weekshift/) · [Run locally](#run-locally) · [How it works](#how-it-works) · [![Build and browser tests](https://github.com/robenhoxha00/weekshift/actions/workflows/checks.yml/badge.svg?branch=main&event=push)](https://github.com/robenhoxha00/weekshift/actions/workflows/checks.yml)

![Five London and New York Mondays with three conflicts highlighted](docs/timeline.png)

## Try the example

1. Open the planner. The [sample](src/sample.ts) starts on 2 March 2026 at 14:00 in London.
2. Check Sam's row on 9, 16 and 23 March. The meeting starts at 10:00 in New York, just as Sam finishes work.
3. Choose **Preview 13:30**. Sam now starts at 08:30 or 09:30. Both people can attend all five meetings.
4. Choose **Apply 13:30** to keep the change. **Undo** restores the previous schedule.

[Inspect the conflicts](docs/conflicts.png) · [See the revised schedule](docs/corrected.png)

## Plan your own meeting

Open **Edit schedule**. Enter a date or use **Pick from calendar**. The first person sets the meeting's time zone. Type a city into the time zone field and select a name such as `America/New_York`. Set each person's workdays and hours. The planner checks the whole meeting, including the end time.

Each segment above the summary represents one week. Stripes mark meetings outside working hours. The timeline shows five weeks at a time. Use the arrows to see more dates.

You can include 2 to 8 people for 2 to 26 weeks. Pick a start on the quarter hour and a duration of 15 to 120 minutes in 15-minute steps. Work hours must start and end on the same day. A meeting may finish exactly at closing time. Crossing local midnight counts as a conflict.

If a clock change skips or repeats a start time, choose another time. A work boundary that falls in a gap or overlap needs review. The planner excludes those uncertain options. Future dates depend on the time zone rules installed in your browser.

**Copy summary** puts names, dates, local times and zones on your clipboard. If your browser blocks copying, select the text in the summary dialog. The app has no calendar connection.

## Privacy

The planner calculates times in your browser. The app keeps inputs in memory and makes no upload requests. Refresh to clear the session. Your clipboard can retain copied summaries. On GitHub Pages, the host logs visitor IP addresses for security. [GitHub Pages hosting details](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

## Run locally

Use Node.js 26.13.1 or a newer 26.x release with npm.

```sh
git clone https://github.com/robenhoxha00/weekshift.git
cd weekshift
npm ci
npm run dev
```

Open the address Vite prints in the terminal, including `/weekshift/`.

## Check your changes

Stop the development server with Ctrl+C. Install the Playwright browsers once per Playwright version.

```sh
npx playwright install chromium firefox
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Playwright tests the production build in Chromium and Firefox with one worker. It checks sample interactions, network requests, layout and selected accessibility rules. CI runs unit tests under UTC and America/Los_Angeles. To inspect the build yourself, run `npm run preview`. See [Contributing](CONTRIBUTING.md) for manual checks.

## How it works

```mermaid
flowchart LR
  A[Schedule editor] --> B[Dedicated worker]
  B --> C[Temporal conversions]
  C --> D[Series scoring]
  D --> E[Timeline and alternatives]
  E --> F[Text summary]
```

The [scheduler](src/plan.ts) adds calendar weeks in the organizer's zone. It calculates each end by adding elapsed minutes to the start instant. It uses native Temporal when available and a bundled fallback elsewhere. [Temporal time-zone resolution](https://tc39.es/proposal-temporal/docs/plaindatetime.html) · [Temporal polyfill](https://github.com/js-temporal/temporal-polyfill)

Each of 96 start times gets one conflict per person per affected week. Fewer total conflicts win. Ties favor the smallest burden on any one person, then the smallest change in minutes, then the earlier time. Only the first two scores can qualify a suggestion as an improvement.

The worker caches work boundaries and builds full local timelines for the original and up to three suggestions. For S starts, W weeks and P people, the calculation takes O(SWP + S log S) time and O(WP + S) space.

## Interface sources

The planner adapts the color tokens from [Harbor Blue](https://21st.dev/community/themes/harbor-blue) by serafimcloud and adapts the [Origin UI calendar](https://21st.dev/@originui/components/calendar) for React DayPicker. The [landscape](src/dawn.svg) is an original local SVG. The date picker loads when opened. Shared controls use [shadcn/ui](https://ui.shadcn.com/), Radix and Lucide. See the [shadcn license](public/shadcn-LICENSE.md) and [Origin UI license](public/origin-LICENSE.md).

## Deployment and licenses

[GitHub Actions](.github/workflows/checks.yml) checks pushes and pull requests. To deploy an approved release, select GitHub Actions in Pages settings. Run the workflow manually on main with **deploy** selected. Keep the repository name aligned with the Vite base path. [Vite paths](https://vite.dev/guide/build) · [Pages settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

The original code is available under the [MIT license](LICENSE). Third-party materials keep their own licenses. The production build includes third-party copyright and license notices in `dist/third-party-licenses.txt`, including Inter under the SIL Open Font License. The accessibility target is [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/).
