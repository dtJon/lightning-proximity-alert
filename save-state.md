# Lightning Proximity Alert — session save state

Read this first to resume. Last updated: 2026-12-04.

## Where things live
- **Repo:** `dtJon/lightning-proximity-alert` (private). Default branch `main`.
  - `upgrade-expo` → PR #1 (Phase 1, Expo SDK 58 upgrade). Head `b137b20` (adds map padding fix). Not merged yet.
  - `sim-storm` → Phase 2 work, branched from `upgrade-expo`. No Phase 2 commits yet.
  - This file lives on the orphan branch `notes/save-state` so it never enters `main`.
    Read it with: `git fetch origin notes/save-state && git show FETCH_HEAD:save-state.md`
- **Archive (frozen, don't change):** `dtJon/strike-alert-react` (old AWS/TestFlight version).
- **Plan page (artifact):** slug `6947f91d-4492-4030-8711-dd7ac1e90920`,
  https://claude.ai/artifact/E12uATBQF2uksoE5tKmKKd. Read it with `read_artifact`; edit with
  `edit_version` (statuses are `s:"todo"|"doing"|"done"|"you"` in the JS `phases` array). Keep it
  updated as work lands. Change **both** the status and the note when ticking an item.
- **User's Mac:** `~/Dev/lightning-proximity-alert` (shared as folder "Dev" via Remote Control, host
  `jons-macbook-air`). Xcode, iPhone 16 Pro Max simulator, Node 23, npm 11. Expo Go installed in the sim.
  Changes reach it only via git (fetch, show commit id + file list, user approves, then
  `git merge --ff-only <sha>`).

## Rules from the user
- Commit author: Jon Lind <jon.lind+git@gmail.com> (set in the repo's local git config).
- Push freely to this repo; branch per phase and open a PR into `main`.
- User-facing name is "Lightning Proximity Alert". Never "demo" or "strike alert" in user-facing text.
  Internal names (slug, bundle IDs `com.strikealerts`, assets, code) are fine.
- No AWS and no secrets in the new repo. The old API Gateway key (`strike-alerts-api-key`, prefix
  `dicJYo1E…`) is the user's to rotate; never print keys.
- Work independently, test quickly, keep the Jest suite growing (30 tests at Phase 1).
- README: the backend narrative is done (uses "we"). "Running it" and "How the simulated storm works"
  sections are still placeholders.

## Stack
Expo SDK 58.1.1, RN 0.88.1, React 19.3, React Navigation 7, react-native-maps 1.29.11,
TypeScript ~6.0.3, jest 30 + jest-expo 58, @testing-library/react-native 14 (`await render`).
Use npm (`npm ci`). In the cloud container, use `EXPO_OFFLINE=1 npx expo install …`.
Checks: `npx tsc --noEmit`, `npx jest`, `npx expo export --platform ios|android`.
Settings come from `src/config.ts` (`EXPO_PUBLIC_*`).

## Status
- Phase 0 and Phase 1 are done (PR #1).
- Padding fix done: the map pads by `CONTROL_PANEL_HEIGHT` (`src/components/layout.ts`) and
  re-centres in `onMapReady`. **Not yet confirmed in the simulator.**
- Unused `Dimensions` import left in `ControlButtons.tsx`; tidy up later.

## Phase 2 design (in progress on `sim-storm`)
- **Storm data.** `src/simulation/storm.json` comes from the Greeley storm of 30 Jun 2023: 319
  strikes, `[secondsSinceStart, metresEast, metresNorth]`, 4286 s long. The cells are scattered
  and drift east about 20 km over the hour; spread is about 25 km (r90).
- **Virtual clock.**
  - `shared/time.ts` `nowSeconds()` gets a pluggable clock:
    `virtualNow = start + (realNow - start) * SIM_SPEED`.
  - `EXPO_PUBLIC_SIM_SPEED`, default 2.
  - The session `{startedAt, origin}` is saved in AsyncStorage so a reload carries on.
  - Start a new session if the old one has ended (about 65 virtual minutes) or the user has
    moved more than ~50 km. Replay starts a new one.
- **Playback.**
  - Compress the recording into 1800 virtual seconds.
  - Add a steady eastward drift so the storm crosses the user. Tune the start offset and velocity
    with a timeline test: All Clear, then Prepare (mid within 20 mi) by about 3–8 min, then
    Shelter (near within 10 mi), then the 30-minute countdown, then All Clear.
  - At 2× the whole run is about 30 real minutes.
- **Strike shim.** `strikes/distance` uses the server's filters: within `distanceKm`
  (treated as a radius), timestamp in `[now-secondsAgo, now]`, newest first, at most `size`.
  IDs are `sim-<session>-<i>`.
- **Locations shim.** `locations/distance` returns 4 invented venues at fixed offsets from the
  session origin (a soccer complex, a high-school stadium, a golf course, a pool), sorted by
  distance.
- **Countdown bug.** `context/location.tsx` `restartCountdown` decrements once per real second.
  It must recompute `1800 - (nowSeconds() - lastNear)` on each tick so it follows the virtual clock.

## UX the user asked for (Phases 2–3)
- **Default focus is the user.** Treat the user's GPS position as the current location
  ("Your location"), with rings, status and countdown around it, zoomed to the location view
  (`BOUNDING_WIDTH_METERS`), not the 300-mile big view.
- **Facility list.** Nearby facilities you can jump to ("in case you're worried about your
  daughter's soccer game"), plus a way back to "Your location".
- **Storm label.** A small "Simulated storm" label with the storm clock and Replay replaces the red
  "Demo Mode" badge.
- **Other Phase 3 fixes:**
  - the poll keeps a stale `currentLocation`;
  - `listener.remove` loses `this`;
  - `console.clear()`;
  - `SafeAreaView` is deprecated: use `react-native-safe-area-context`.

## Later
- Phase 4: README sections and screenshots (taken from the simulator on the Mac).
- Phase 5: the user runs it in Expo Go with their account.
- Cloud environment `strike-alert-react` (env_01PbGfrGGkhi5w55ApHsAUVY): its setup script still
  points at the old repo and uses yarn. Update it for the new repo with `npm ci`.
