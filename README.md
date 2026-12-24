# Body Sculpt 2.0

A lightweight, local-first workout tracker. The existing dark/gold muscle-group grid, customizable exercises, sets, images, sorting, calculator and JSON backup are retained. There are no production dependencies or account requirements.

## Run
Serve the repository over HTTP (localhost) or HTTPS, not a `file://` URL:
```sh
npm start
npm run check
npm test
```
Open http://localhost:8000. For browser smoke tests:
```sh
npm install --no-save --package-lock=false playwright@1.56.1
npx playwright install chromium
node tests/browser.mjs
```
GitHub Actions runs the source checks, model regressions and Chromium browser smoke test. The workflow uses disposable synthetic workout data.

## Upgrade and data safety

- On first start at the same web origin, v2 reads the previous `BSCULPT::APPDATA::v1` and associated localStorage keys and migrates into IndexedDB. The original legacy keys are **not removed or updated**. If the old app is on a different origin or device, export a backup there, then import it into v2.
- Legacy v4 and v2 exports are supported. V5 exports include all groups, set IDs, calculator settings, history, routines and the active session. V4 duplicated names may already have shared entries; v2 copies those shared values into separate rows and reports this in Recovery. Missing/corrupt legacy values and insecure image URLs are noted, not invented. A malformed backup is rejected prior to changes.
- The app validates the complete model before committing an atomic IndexedDB transaction. Stable group/exercise/set IDs are independent of names. A recovery snapshot is automatically written before destructive operations (imports, edits of existing entities/set layouts, calculator replacement, deletion, reset, session transitions). Restore swaps current data with the previous snapshot. It is a one-step recovery, not a full version history.
- Keep periodic exported JSON backups. Browser-local storage can still be removed by clearing site data, browser policies, device failure or private browsing. There is no cloud sync. Do not use v1 and v2 in parallel expecting their data to synchronize.
- Old `app.html` and `calculator-shell.html` links redirect to the single app. The formerly separate percentage mode is replaced by the shared configurable calculator; saved weights/reps survive migration.

## Training workflow

Start a workout or start a saved routine, enter actual weight/reps, mark each set complete, and finish the session. Marking a set complete starts that exercise's configured rest timer. Changing a recorded row clears its completion mark so it can be confirmed again. History contains snapshots of finished sessions and never invents historic dates from older latest-value records. Progress shows the heaviest completed load and latest session volume. Calculator loads are estimates; actual completed sets must be confirmed separately.

Equipment options distinguish total machine plate load, barbell plates per side including unloaded bar, and dumbbell weight per hand. The plate calculation lists counts using provided sizes (not inventory quantities) and reports unmatched remainder. Calculator rounding preferences persist per exercise. Uploaded raster images are resized to at most 900 px and compressed when possible; remote HTTPS images may be unavailable offline and are not cached by the service worker.

## PWA

HTTPS or localhost is required for service workers and installation. The app caches its own language/style/icon assets on first successful load; existing IndexedDB data remains available offline. Remote image content may require the network. Install prompts depend on browser/platform; on iOS use Safari's Add to Home Screen. To publish an updated shell, increment the cache version in `service-worker.js`.

## Architecture

`js/model.js` — versioned schema, migration, backup, sessions and routines; `js/storage.js` — transactional IndexedDB store; `js/calculator.js` — shared math/validation; `js/app.js` — DOM UI, timer and import/export; `css/styles.css` — original visual style with responsive and accessible improvements. No inline event-handler markup; remote images require HTTPS; restrictive CSP; keyboard focus and Escape support for dialogs.
