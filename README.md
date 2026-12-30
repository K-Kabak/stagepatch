# StagePatch

Arrange a live stage and check a 32-channel input list before soundcheck.

[Open StagePatch](https://stagepatch-one.vercel.app/) · [Delivery notes](PLAN.md)

![StagePatch editor running in Chromium](desktop.png)

## Try a collision

Select Lead vocal and change its channel to 2. Both sources stay visible. Assign a free channel to restore printing. Drag sources or use arrow keys on a focused marker. Use your browser's Print to PDF for a handoff.

The default workspace stores data in this browser. Choose Create room and then Invite for cross-device editing. Open another tab on the same origin for live updates. Pause stops messages but tabs still share local storage. Load once online before offline use. The show title is local.

## Run with room sync

Use Node 24.12+ and npm. Run one process per SQLite file.

```sh
npm ci
npm run build
npm test
npm start
```

Open http://127.0.0.1:3000 and choose Create room. Invite reveals a private edit link. Open it in another browser profile on the same computer. Pause one profile, edit different sources, then resume. Each client polls every two seconds. To run browser checks with the server running:

```sh
npx playwright install chromium
node verify.mjs
```

## Consistency and trust

Each source has a stable ID and logical revision. Replicas keep the highest revision per source with a serialized tie break. Deletes leave tombstones. Independent assignments survive collisions. Concurrent edits to the same source can overwrite one another. Printing captures local state and does not certify server approval.

The loopback server hashes bearer capabilities into SQLite keys. Every link holder can edit. No account recovery or revocation. Keep rooms private. Public hosting requires HTTPS, provisioning controls, rate limits and retention policies. The 256-record room cap includes deleted sources. Clearing site data removes local work.

The first server start creates the strict rooms table. Back up stage.db with the process stopped. GitHub Actions checks the build and HTTP tests. Vercel serves the UI and api/sync.ts independently. Production uses Supabase PostgreSQL with row-level security and a restricted RPC. Apply migration.sql once to an empty project and configure DB_PUBLIC_KEY with its publishable key. Update the project hostname in api/sync.ts for another deployment. Each request reads the current version and retries stale writes. A later poll retries outstanding edits. Free projects may pause during inactivity. Run node rooms.mjs https://stagepatch-one.vercel.app/ to test collaboration across independent contexts.

Use Equipment to place a source, then edit its channel and type in the inspector. History restores up to 80 local snapshots, including displaced edits. Restoring sends another edit. Older clients may drop equipment types. Run node views.mjs against a running local build for viewport checks.
