# KSPS Gallery migration: GitHub Pages + Apps Script API

This change is prepared on branch `migration/github-pages-api`; it does not change the live `main` branch.

## Files changed
- `index.html`: same gallery UI, but replaces `google.script.run` with a JSON API call and replaces `google.script.url.getLocation` with URL query parsing.
- `Code.html`: same Apps Script server functions plus a restricted `doPost(e)` dispatcher. All 29 API methods used by the current page were matched against existing server declarations.
- `migration/worker.js`: Cloudflare Worker proxy that follows the Apps Script ContentService redirect server-side and returns JSON with CORS headers.

## Install order

### A. Apps Script (backend)
1. Back up the current Apps Script project.
2. Open Apps Script and replace the contents of its server-side `Code.gs` with the updated contents of this repository's `Code.html` (the repository keeps the existing filename `Code.html`).
3. Do not run `setupSystem()`, do not clear Script Properties, and do not change the Drive folder ID or report spreadsheet.
4. Deploy > Manage deployments > Edit the existing Web App > New version > Deploy.
5. Keep Execute as the deploying account and access set to Anyone, as currently configured.

### B. Cloudflare Worker
1. In Cloudflare Dashboard, create a Worker.
2. Paste `migration/worker.js`.
3. Add a Worker variable named `GAS_WEBAPP_URL` with the current Web App URL:
   `https://script.google.com/macros/s/AKfycbyz6j180OtINerqovR4ao8CamKisOqdzkiokR3vvi5UBr94k2Dks7c8XbVtsqgGDNE/exec`
4. Deploy and copy the Worker URL, e.g. `https://<worker-name>.<account>.workers.dev`.
5. Open the Worker URL in a browser. It should return JSON with `ok:true` and `configured:true`.

### C. GitHub Pages
1. In `index.html`, replace `https://SET-WORKER-URL-HERE.workers.dev` in `API_URL` with the actual Worker URL.
2. Merge this branch/PR into `main` only after the Apps Script backend and Worker are deployed and tested.
3. GitHub Pages should then serve the UI at `https://apisak3975-dev.github.io/KSPS/`.

## Test checklist
- GET Worker URL shows `ok:true`, `configured:true`.
- Gallery list and search.
- Open one album and navigate subfolders/photos.
- Admin login and report list.
- Upload a test photo to a test/known folder only after read-only tests pass.
- Test iPhone Safari, then Facebook in-app browser.

## Data preservation
This patch does not change Google Drive contents, folder IDs, spreadsheet IDs, Script Properties, admin password, or the existing admin session logic.
