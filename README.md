# TDB Prasadam Frontend

A small app for pre-ordering temple prasadam. A devotee picks a temple, orders items and collects them at a counter on a chosen date. Counter staff look up orders on a separate page.

There is no backend. A typed mock API inside the app keeps its data in memory, so orders go back to the sample data when the page is refreshed.

## Prerequisites

- Node.js 22.13 or later
- npm 10 or later

## Run it

```bash
npm ci
npm run dev
```

Open http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm test` | Runs all tests once |
| `npm run test:watch` | Runs tests again on every change |
| `npm run lint` | Checks the code with Oxlint |
| `npm run build` | Checks types and builds into `dist` |
| `npm run preview` | Serves the build at http://localhost:4173 |

## Mock API

Every call takes 200 to 1000 ms and 10% of calls fail, like a real network. To change the failure rate, copy `.env.example` to `.env.local`, set a value from 0 (never fails) to 1 (always fails) and restart the server:

```
VITE_API_FAILURE_RATE=0
```

Missing or invalid values use 0.1.

## Stack

React 19, TypeScript (strict), Vite, Tailwind CSS, React Router, TanStack Query, Zustand (cart), React Hook Form and Zod (order form), Vitest and React Testing Library.

## Folder structure

```
src/
  api/         types, sample data, mock API, query client and query hooks
  components/  items list, cart, order form, orders list, loading and error messages
  pages/       one component per route
  store/       cart saved in the browser
  test/        test setup and render helper
  utils/       currency and date helpers, order form rules, order filters, focus after a retry
  App.tsx      header, navigation, routes and focus on page change
  main.tsx     entry point and providers
```

Tests sit next to the file they test.

## Pull requests

Each problem is delivered in its own pull request, linked here.

- P1 Items list: https://github.com/ananthikaanu/tdb-prasadam-frontend/pull/6
- P2 Cart and order form: https://github.com/ananthikaanu/tdb-prasadam-frontend/pull/7
- P3 Order confirmation: https://github.com/ananthikaanu/tdb-prasadam-frontend/pull/8
- P4 Orders list: https://github.com/ananthikaanu/tdb-prasadam-frontend/pull/9
- P5 Mobile and accessibility: https://github.com/ananthikaanu/tdb-prasadam-frontend/pull/10
