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

Each source carries a sparse version vector. Replicas discard dominated versions and retain concurrent heads, including deletions. Resolve by choosing one entire source version. This joins all seen clocks and increments the local counter. Concurrent resolutions can conflict again. Legacy snapshots still use numeric revisions. Close old clients before collaboration. The protocol bounds a source at 128 actors and 16 alternatives. A fresh tab uses a new actor.

The loopback server hashes bearer capabilities into SQLite keys. The original room URL is a permanent owner credential. Keep it private. New 24h link rotates the single guest editor link. Revoke link stops future server exchanges. Cached copies remain accessible offline. Old shared owner links retain access. Keep rooms private. Public hosting requires HTTPS, provisioning controls, rate limits and retention policies. The 256-record room cap includes deleted sources. Clearing site data removes local work.

The first server start creates the strict rooms table. Back up stage.db with the process stopped. GitHub Actions checks the build and HTTP tests. Vercel serves the UI and api/sync.ts independently. Production uses Supabase PostgreSQL with row-level security and a restricted RPC. Apply migration.sql followed by invitations.sql once to an empty project and configure DB_PUBLIC_KEY with its publishable key. Update the project hostname in api/sync.ts for another deployment. Each request reads the current version and retries stale writes. A later poll retries outstanding edits. Free projects may pause during inactivity. Run node rooms.mjs https://stagepatch-one.vercel.app/ to test collaboration across independent contexts.

Use Equipment to place a source, then edit its channel and type in the inspector. History restores up to 80 local snapshots, including displaced edits. Restoring sends another edit. Older clients may drop equipment types. Run node views.mjs against a running local build for viewport checks.

## Production workflow

Projects & rider creates independent browser-local workspaces. Duplicate to start a new room without tombstones. Titles and notes stay on the device. Use Print and Save as PDF for a plot plus input, output and hardware tables. Resolve conflicting versions and duplicate patches first. A printed sheet reflects local state.

Each stage symbol represents one connection or an unpatched stand. Create separate sources for individual drum microphones or stereo legs. Inputs 01–32 and outputs O01–O16 use independent banks. Legacy monitor channels 17–32 map to outputs 1–16 by subtracting 16. Stands become unpatched. Review the output sheet before sharing.

Run node branch.mjs with the test server URL to simulate competing edits and guest revocation. This creates a disposable room. Never paste a real owner link into logs.
