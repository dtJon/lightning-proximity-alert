# Lightning Proximity Alert — behaviour spec

This describes what the app does, taken from the code of the original app (the
TestFlight version). The business logic in `src/context/location.tsx` is unchanged from that
app apart from formatting, so file references below point at this repo.

The aim is to pull these rules out of the React components into plain, tested modules. Each rule
has an id (`R1`, `R2` …) so code and tests can refer to it. Known defects in the original are
listed separately (`D1` …): they are bugs to fix, not behaviour to keep.

## 1. Core idea

A thunderstorm's lightning is tracked around one point: the user's position, or a facility they
pick (a stadium, a golf course). Over a rolling 30-minute window the app counts strikes within
10 miles and within 20 miles of that point and turns them into one of three statuses. After a
strike within 10 miles it counts down 30 minutes; if no other strike lands within 10 miles in that
time, the status goes back to All Clear.

## 2. Terms and constants

| Name                     | Value                                         | Where                                                                             |
| ------------------------ | --------------------------------------------- | --------------------------------------------------------------------------------- |
| Inner radius ("near")    | 10 mi = 16,093.4 m                            | `INNER_CIRCLE_RADIUS`, `src/shared/safety-status-distances.ts`                    |
| Outer radius ("mid")     | 20 mi = 32,186.9 m                            | `OUTER_CIRCLE_RADIUS`                                                             |
| Facility view width      | outer diameter + 15% = 74,030 m (about 46 mi) | `BOUNDING_WIDTH_METERS`                                                           |
| First view width         | 300 mi = 482,700 m (`MILE_IN_METERS` is 1609) | `INITIAL_DIAMETER_IN_METERS`, `Home.tsx`                                          |
| Strike window            | 30 min                                        | `config.minutesOfHistoricalStrikes` (`EXPO_PUBLIC_MINUTES_OF_HISTORICAL_STRIKES`) |
| First-view strike window | 30 min                                        | `config.minutesOfHistoricalStrikesBigView`                                        |
| Poll interval            | 15 s                                          | `config.refreshApiTimerIntervalSeconds`                                           |
| Strikes per query        | at most 200                                   | `QUERY_STRIKES_LIMIT`, `src/api/data.ts`                                          |
| All-clear countdown      | 30 min = 1800 s                               | `COUNTDOWN_DURATION_SECONDS`, `location.tsx`                                      |
| Counter labels           | "10 Miles", "20 Miles"                        | `NEAR_LABEL_TEXT`, `MID_LABEL_TEXT`                                               |

Distances are great-circle (haversine, earth radius 6,371,000 m): `getDistanceInMeters`,
`src/shared/distance.ts`. Times are epoch seconds from `nowSeconds()` (`src/shared/time.ts`).

A **strike** (`IStrike`) has `id`, `timestamp` (epoch seconds), `point {lat, lon}`, and optionally
`dateTimeISO` and `pulseType`.

## 3. The watched point

- **R1.** Until the user picks something, the watched point is the user's GPS position.
- **R2.** Picking a facility (in the Select Facility popup, or the callout of its map pin) makes the
  facility the watched point (`setCurrentLocation`). Its name shows in a purple bar above the map.
- **R3.** Tapping a strike marker makes that strike's position the watched point, shown with a
  yellow pin and no name bar.
- **R4.** Changing the watched point clears every strike held so far and the countdown
  (`doResetStrikes`, applied on the next poll), then polling restarts around the new point.
- **R5.** Setting the watched point to nothing (`setCurrentLocation(null)`) stops everything: status
  back to `DEFAULT`, countdown cleared. (No control in the UI does this today.)

## 4. Fetching strikes

- **R6.** On start, and on every change of watched point, the app queries strikes, then polls again
  every 15 s (`getStrikes` in `Home.tsx`).
- **R7.** Query: strikes from the last 30 minutes, up to now, within a distance of the watched
  point, at most 200 (`searchStrikesByCoordinates` → path `strikes/distance` with `lat`, `lon`,
  `secondsAgo`, `distanceKm`, `size`).
  - Around the user (R1) the distance is 482.7 km; around a facility or strike it is 74.03 km.
    See D5: the app passes the view's _width_ as the search _radius_.
- **R8.** Each poll asks for the whole 30-minute window again; results are merged with what is
  already held (R10).
- **R9.** Polling stops when the app goes to the background or inactive and restarts when it comes
  back to the foreground (`onAppStateChange`).

## 5. Sorting strikes by distance

- **R10.** Each poll (`setCurrentStrikes` → `parseStrikeDistances` → `setDistanceRefsAndStates`):
  1. Measure each new strike's distance to the watched point.
  2. Put it in **near** if `distance < 10 mi`, else **mid** if `distance < 20 mi`, else **far**.
     (Strict `<` on both edges.)
  3. For each band, drop held strikes with `timestamp <= now - 30 min` (expiry), then add the new
     ones, keeping the first copy of each `id` (de-duplication).
- **R11.** The bands are disjoint: a strike in near is not also in mid.

## 6. Safety status

Computed from the held near and mid strikes after every update (`setSafetyStatusByStrikes`).

| Status                | When                                        | Message                    | Colour           |
| --------------------- | ------------------------------------------- | -------------------------- | ---------------- |
| `DEFAULT`             | before any data, and after a full stop (R5) | ALL CLEAR                  | green `#38b349`  |
| `SHELTER_IMMEDIATELY` | at least one near strike                    | SHELTER IMMEDIATELY (bold) | red `#d0021b`    |
| `PREPARE_TO_SHELTER`  | no near strike, at least one mid strike     | PREPARE TO SHELTER (bold)  | yellow `#fbdc15` |
| `ALL_CLEAR`           | no near and no mid strikes                  | ALL CLEAR                  | green `#38b349`  |

- **R12.** Precedence is Shelter, then Prepare, then All Clear. Far strikes never affect status.
- **R13.** Because near strikes expire 30 minutes after they land (R10), Shelter lasts until 30
  minutes after the _latest_ strike within 10 mi. It then drops to Prepare if any strike within
  20 mi is less than 30 minutes old, otherwise to All Clear.
- **R14.** The status config (`src/api/safety-status-config.ts`) also gives the glow-bar image
  (`assets/glow-bar/Clear|Prepare|Shelter.png`) and the inner ring's fill: transparent for clear,
  the status colour at alpha `0x50` for Prepare and Shelter.

## 7. Countdown

- **R15.** While in Shelter, the countdown shows `30:00 - (now - latest near strike time)` as
  `MM:SS`, updated every second (`restartCountdown`).
- **R16.** Each new near strike restarts it from that strike's time.
- **R17.** It shows only while in Shelter. When it reaches zero the near strikes have expired
  (R13), so the status changes and the countdown text clears.
- **R18.** It clears when the watched point changes (R4) or on a full stop (R5).

## 8. Strike counter (the overlay)

- **R19.** "30-MINUTE STRIKE COUNTER" with two boxes:
  - **10 Miles** = number of near strikes;
  - **20 Miles** = near + mid, so it counts everything within 20 mi, the 10-mile strikes
    included.
- **R20.** Below them: the glow bar for the status, with the countdown in it, then the status
  message in the status colour.
- **R21.** The counts and the status always apply to the watched point (R1–R3), including the
  user's own position before any facility is picked (R24).

## 9. Map

- **R22.** The first view is centred on the user, with a red pin for the user. The original
  opened 300 mi across; this app opens at the 46-mile facility view (as `square-layout-reference`
  did) so the storm is easy to see. Scrolling, zooming, pitch and rotation are off.
- **R23.** Picking a facility animates the map over 2 s to a 46-mile view centred on it.
- **R24.** Rings are drawn around the watched point: the picked facility or strike, or the user
  until one is picked (the original drew none around the user):
  - inner, 10 mi: white 2-pt line, filled per R14;
  - outer, 20 mi: thin dashed dark line, no fill.
- **R25.** Every held strike (far, mid, near) is a 12-pt marker. Its opacity fades with age:
  `min(1, max(0.1, 1 - age / 1800) + 0.3)`, so from 1 down to 0.4 at 30 minutes.
- **R26.** The latest near strike (`getIsLastNearStrikeId`) uses the highlighted marker image
  (`strike_plot_20px-nearest.png`).
- **R27.** Facility pins are coloured by follow mode: Always green, When Nearby blue, Off black.
- **R28.** Map labels: "30 minutes of historical strikes" top right; a red "Demo Mode" tag top left
  when `config.demoMode` is on, with the speed when it is not 1× ("Demo Mode 2x"). (Phase 3 asks about renaming the tag; it is user-facing text.)
- **R29.** The view is centred in the part of the map above the overlay, not behind it
  (`fitRegionAboveOverlay`, `src/shared/distance.ts`).

## 10. Facilities and follow modes

- **R30.** The facility list is the Denver venues in `src/api/venues.ts` (replacing the AWS
  locations index), nearest to the user first, at most 50.
- **R31.** Each facility has a follow mode: Off (`NEVER`), Always (`ALWAYS`), When Nearby (`NEAR`),
  set from a sheet ("Choose to be notified always, when you are nearby or turn off notifications
  for …"). Modes other than Off are kept in AsyncStorage (`locationFollows`) and loaded on start.
- **R32.** In this app, follow modes only colour the pins (R27). The original registered for push
  notifications that the AWS backend sent; that backend is gone, and there is no local
  replacement. The original also had geofencing at one point; it is not needed for this app.
- **R33.** A device record (`id`, `key`, `permissionDate`, `permissionGranted`) is created once and
  kept in AsyncStorage. It is not used for anything else now.

## 11. Start-up

- **R34.** In demo mode the position is downtown Denver and the phone's location is never asked
  for. With demo mode off, ask for foreground location permission; if denied, stop (see D7).
- **R35.** Read the position (demo mode off only), set the 300-mile first view, start polling around the user, load the
  facility list sorted by distance, then show the screen.
- **R36.** The Select Facility popup is open on start, over the overlay, while the sky is clear.
  It closes by itself the first time the status turns Prepare or Shelter, to show the overlay
  (the original never closed it by itself). The "Show Locations" bar opens it again; tapping above
  it or picking a facility closes it.

## 12. Simulated storm (demo mode)

The AWS search API is gone. In demo mode the `strikes/distance` query is answered from a recorded
storm replayed around the user. The working version is on branch `square-layout-reference`
(`src/simulation/replay.ts`, `session.ts`, `src/shared/time.ts`); it comes over in the `sim-storm`
step without that branch's logic changes (see §14).

- **S1.** The recording: 319 de-duplicated strikes of the Greeley storm of 2023-06-30, 4286 s
  long, stored as `[t, eastMetres, northMetres]` relative to the storm centre
  (`src/simulation/storm.json`, rebuilt from the CSV by `scripts/build-storm.js`).
- **S2.** A session starts at the first query. Its origin is the queried point; virtual time
  starts at the real start time and runs `config.simSpeed` times faster (default 3, shown in the
  "Demo Mode 3x" tag; `EXPO_PUBLIC_SIM_SPEED=10` for quick testing). `nowSeconds()` follows the
  virtual clock (`setClock`), so the window, expiry, countdown and marker fading all run on it.
- **S3.** Placement: the recording (unchanged) compressed into 1800 virtual s; the storm centre
  starts 45 km west of the origin and drifts 25 km east over the playback, so it crosses the
  origin. The session starts 480 virtual s (8 storm-minutes) into the storm
  (`START_SKIP_SECONDS`). The strikes before that are kept, in the past, so the first "last 30
  minutes" query returns a storm already in progress to the west, all beyond 20 mi, as the server
  would have for a storm that began before the app opened.
- **S4.** The query is answered like the server: strikes with `now - secondsAgo <= timestamp <= now`
  within `distanceKm`, newest first, at most `size`.
- **S5.** The session is kept in memory only. Each launch of the app (a cold start, such as
  reopening it after swiping it away) is a new process and starts a fresh storm; resuming from the
  background keeps the storm. A session saved by an earlier version is removed on the first query.
  A new storm also starts when the last has ended (lead-in + playback + 30 min + 60 s) or the
  query point is more than 50 km from the origin.
- **S6.** The demo schedule, in real time (T+ minutes:seconds after the app starts) at the
  default 3×, around downtown Denver: the storm is on the map at T+0:00 (history); Prepare about
  T+0:45 (the facility list closes, R36); Shelter about T+2:43 with the countdown; All Clear about
  T+16. At 2×: Prepare T+1:08, Shelter T+4:04, All Clear about T+24. Pinned by tests in
  `src/simulation/__tests__/replay.test.ts`.
- **S7.** In demo mode the user's position is downtown Denver (39.7392, -104.9903). There is no
  location permission prompt, and the map doesn't show the phone's real position.

## 13. Known defects in the original

- **D1. Countdown drifts.** `restartCountdown` decrements a counter once a second instead of
  recomputing `1800 - (now - lastNear)`. Timer delays make it drift, and with the virtual clock at
  2× it runs at half speed. Fix: recompute on each tick (`p2-countdown`).
- **D2. Flicker at zero.** When the countdown passes zero it calls
  `setDistanceRefsAndStates(null, lastTimestamp - 1)`. That cutoff keeps the latest near strike
  (`timestamp > lastTimestamp - 1`), so the status stays Shelter and the countdown restarts at a
  negative value, showing `-1:-1`, once a second until the next poll expires the strike. Fix:
  expire with the normal cutoff `now - 30 min`.
- **D3. Restart on every poll.** While in Shelter every poll restarts the countdown interval even
  when the latest near strike has not changed. Harmless once D1 is fixed, but only a new latest
  near strike should restart it.
- **D4. Results can be cut.** The server query had no sort, so with more than 200 strikes in range
  an arbitrary 200 came back and recent near strikes could be missed. `lastTimestamp` is tracked
  in `Home.tsx` but never sent. The replay sorts newest first (S4), which is what was meant.
- **D5. Width used as radius.** `getStrikes` passes the view width as `distanceKm`, so strikes are
  fetched out to 46 mi (facility) or 300 mi (first view) in radius, double the view. Only far
  strikes are affected; status and counts are not.
- **D6. All Clear before data.** `DEFAULT` shows "ALL CLEAR" before the first answer arrives.
- **D7. Stuck on the splash.** If location permission is denied or no position is available,
  `loading` is never cleared and the splash stays. There is no message. Demo mode no longer asks,
  so this only affects `EXPO_PUBLIC_DEMO_MODE=false`.
- **D8. Dead code.** `setLocationFollow` builds a `Promise.all` it never uses; `createDemoStrikes`,
  `getLocationById`, `demoFlashTimer`, `timerStarted`, `selectedLocationCoords` and the
  `glowRing` images are unused.

Fixing D1–D3 is planned (`p2-countdown`). D4 is handled by the replay. D5–D8 need the user's OK
before changing, since they change what the app shows.

## 14. What `square-layout-reference` changed, and what to keep

That branch was a redesign. Its logic changes go against this spec and must not come back:

- a 30-mile `WATCH_RADIUS_METERS` and a 66-mile view instead of the 46-mile facility view
  (breaks R7, R23);
- the first view and first query at the facility size instead of 300 mi (breaks R22, R7);
- the square map with the facility list always shown, instead of the overlay and the popup
  (the overlay and popup are the original layout; R36 only closes the popup when a storm arrives).

Worth keeping from it:

- rings around the user until a facility is picked (R24), so the overlay's numbers match what
  the map shows;
- the storm replay and virtual clock (§12): `replay.ts`, `session.ts`, `time.ts`, the `simSpeed`
  setting and the `search()` shim in `data.ts`;
- **layout help:** measuring the screen and computing sizes in a pure, tested function
  (`mapHeightFor`, `src/components/layout.ts` at commit `9b461f7`) instead of
  `Dimensions.get("window")` at import time. The same approach fits the original layout: size the
  overlay (now a fixed 40% of the window, `CONTROL_PANEL_HEIGHT`) and the popup from the measured
  area below the header, and feed that height to `fitRegionAboveOverlay` (R29). This keeps the
  original look while fixing the map's height and centring on different phones.

## 15. Where the rules should live

A suggested split, so each rule can be unit-tested without React:

| Module                                                                                | Rules                      |
| ------------------------------------------------------------------------------------- | -------------------------- |
| `src/rules/bands.ts`: `classify(point, strikes)`, `mergeAndExpire(held, new, cutoff)` | R10, R11                   |
| `src/rules/status.ts`: `statusFor({near, mid})`, `countdownSeconds(now, latestNear)`  | R12, R13, R15, R16, D1, D2 |
| `src/rules/counter.ts`: `counts({near, mid})`                                         | R19                        |
| `src/rules/markers.ts`: `opacityForAge`, `latestNearId`                               | R25, R26                   |
| `src/rules/query.ts`: radius and window for the watched point                         | R7, D5                     |
| `src/simulation/*`                                                                    | S1–S6                      |

`context/location.tsx` would then only hold state and timers and call these.
