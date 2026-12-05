# Service health

A dashboard for spotting deteriorating services in daily usage data. Next.js hosts the React dashboard and its API on one server. SQLite stores the observations used for reliability calculations.

[Open the live dashboard](https://safeai-dashboard-vert.vercel.app)

## Run locally

Use Node.js 22.13 or later and npm. From a fresh clone, run:

```sh
npm ci && npm start
```

Open http://localhost:3000. Subsequent launches use `npm start`. The command imports the bundled snapshot before starting the local Next.js server. The SQLite file lives under `.data/`. Replacing `service-usage.json` and restarting refreshes the snapshot in one transaction. Restarting with the same file reuses the existing import.

Run the tests with `npm test`.

## Reading the dashboard

The default period is the last seven calendar days in the file. Any selected period is compared with the immediately preceding period of equal length. The service filter and name search use the services returned by the database. Click a metric heading to sort by that metric. Click a service name to see daily error rates across both periods, then select a bar for its request and error counts.

Error rate is total errors divided by total requests, expressed as a percentage. Change is the difference between rates in percentage points. The callout highlights the visible service whose rate increased the most among services with complete data in both periods. Search rose from 0.84% to 2.70% in the default comparison.

`GET /api/usage` returns the default comparison. Pass both `from` and `to` as YYYY-MM-DD to request a custom period.

## Data decisions

- The import normalizes service and region names and groups by date, service, and region. The two identical payments rows on October 12 count once.
- The October 19 payments rows conflict after normalization. Both are excluded from calculations and the dashboard shows the coverage issue. The gateway observation also remains missing that day. The original records remain in the JSON.
- The database stores the fields needed for the reliability metrics. The two missing latency measurements and the negative cost remain in the raw file. Valid request and error counts on those rows still contribute.
- Rates use available observations. If either window has missing days or conflicts, the change is unavailable. With zero requests, the rate is unavailable.

## One thing I’d change

Use service-specific alert thresholds informed by operational targets and a longer history. The current callout ranks increases without a threshold for when an increase is operationally significant.
