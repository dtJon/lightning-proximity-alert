# Lightning Proximity Alert

**Lightning Proximity Alert** tells the people running an outdoor venue when lightning is getting
close enough to clear the field, and when it is safe to go back out.

The app applies a simple safety rule: when lightning strikes within 10 miles, everyone takes
shelter, and it is only safe to go back out once 30 minutes have passed without another strike
that close. It plots
cloud-to-ground strikes on a map around the venue (or around you), counts the strikes within 10
and 20 miles over the last 30 minutes, and shows one clear status:

- **All Clear** (green): nothing within 20 miles.
- **Prepare to Shelter** (yellow): strikes within 20 miles.
- **Shelter Immediately** (red): a strike within 10 miles, with a 30:00 countdown that restarts
  with every new strike that close. When it reaches zero, the status goes back to All Clear.

The app was originally built against a live AWS backend fed by a commercial lightning data feed
and tested through TestFlight. This version runs with **no backend at all**: it
replays a real recorded thunderstorm over downtown Denver, so anyone can run it, any day,
whatever the weather.

## See it

_[Insert recording here: the storm moving in from the west, Prepare to Shelter, Shelter
Immediately with the countdown, and back to All Clear.]_

## Try it

**On your own phone, with Expo Go (no install from a store):**

_[Insert expo.dev link here.]_ Since May 2026, Expo Go only opens published projects owned by your
own Expo account or by an Expo organization you belong to
([Expo changelog](https://expo.dev/changelog/expo-go-loading-changes-may-2026)), so to use the
link, ask to be added to the project's Expo organization, then open it in Expo Go signed in to
that account.

**From the source**, on a phone or a simulator: see [Running it](#running-it) below.

The app's rules (distance bands, statuses, the countdown, the map, the storm replay and the known
defects of the original) are written up in [`spec.md`](spec.md).

## How it works, end to end

**The original system** had three parts:

1. **A lightning data pipeline on AWS.** Strikes from a commercial lightning feed were cleaned,
   de-duplicated and loaded into Amazon OpenSearch, in 30-minute indexes.
2. **APIs.** A search API (API Gateway and a Lambda) answered "strikes within this distance in
   the last N seconds" and "venues near here". A second API kept devices, venues and follow
   settings in DynamoDB.
3. **The app** (React Native with Expo). Every 15 seconds it asked the search API for the last 30
   minutes of strikes around the selected venue or the phone's position, sorted them into the 10-
   and 20-mile bands on the phone, and set the status and countdown. Users could follow venues
   (always, or only when nearby), and the app registered the phone for push notifications.

The details of the backend are in
[The original production backend](#the-original-production-backend-retired) below.

**This version** keeps the app and replaces parts 1 and 2:

- The app's screens and status rules are the original ones, upgraded to Expo SDK 58.
- The strike search is answered on the phone by a replay of a recorded storm, through the same
  request the app made to the search API, so nothing above the data layer changed. See
  [How the simulated storm works](#how-the-simulated-storm-works).
- The venues are eight outdoor venues around Denver, built in; follows are kept on the phone.
  Push notifications and geofencing were removed.

## Running it

You need a current LTS release of Node, npm, access to this repository (it is private), and
either the Expo Go app on a phone or an iOS Simulator or
Android emulator. The app uses Expo SDK 58, so Expo Go must be a version that supports SDK 58.

```bash
git clone https://github.com/dtJon/lightning-proximity-alert.git
cd lightning-proximity-alert
npm ci
npx expo start
```

- **On a phone:** scan the QR code that `npx expo start` prints (with the Camera app on
  iOS, or from Expo Go on Android). If the phone is not on the same network as the computer, use
  `npx expo start --tunnel`. On an iPhone, Expo Go and the terminal must be signed in to the same
  Expo account (`npx expo login`).
- **On a simulator:** press `i` for the iOS Simulator or `a` for the Android emulator.

Allow location access when asked. In demo mode the app places you in downtown Denver whatever
your real position, so the storm and the venues line up.

### What you will see

The storm starts as soon as the app opens, in real time at the default speed of 3× (the red
**Demo Mode 3x** tag):

| T+ (min:sec) | What happens                                                                                                          |
| ------------ | --------------------------------------------------------------------------------------------------------------------- |
| 0:00         | The storm is already on the map to the west. The Select Facility list is open. Status **All Clear**.                  |
| about 0:45   | Strikes within 20 miles: **Prepare to Shelter**. The list closes to show the strike counter.                          |
| about 2:43   | A strike within 10 miles: **Shelter Immediately**, and the 30:00 countdown starts. Each new close strike restarts it. |
| about 16:00  | The countdown runs out: **All Clear** again.                                                                          |

Pick a venue from **Show Locations** to move the 10- and 20-mile rings to it. Quitting the app
and opening it again starts a fresh storm; switching away and back carries on the same one.

### Settings

Settings are `EXPO_PUBLIC_*` environment variables, read in `src/config.ts` when the app is
bundled. Restart with `npx expo start --clear` after changing one.

| Variable                                             | Default | What it does                                                                                                                                       |
| ---------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_SIM_SPEED`                              | `3`     | How much faster than real time the storm and the countdown run. `1` is real time; `10` runs a whole storm, countdown included, in about 5 minutes. |
| `EXPO_PUBLIC_DEMO_MODE`                              | `true`  | Places you in downtown Denver and shows the Demo Mode tag. With `false` the app uses your real position, and the storm replays around it.          |
| `EXPO_PUBLIC_REFRESH_API_TIMER_INTERVAL_SECONDS`     | `15`    | How often the app asks for strikes.                                                                                                                |
| `EXPO_PUBLIC_MINUTES_OF_HISTORICAL_STRIKES`          | `30`    | The strike window around a picked facility.                                                                                                        |
| `EXPO_PUBLIC_MINUTES_OF_HISTORICAL_STRIKES_BIG_VIEW` | `30`    | The strike window around you before a facility is picked.                                                                                          |
| `EXPO_PUBLIC_ENABLE_LOGGING`                         | `false` | Logs the strike counts and status changes.                                                                                                         |

For example, to watch a whole storm quickly:

```bash
EXPO_PUBLIC_SIM_SPEED=10 npx expo start --clear
```

### Checks

```bash
npx jest
npx tsc --noEmit
npm run format:check
```

## How the simulated storm works

The app's screens ask for strikes exactly as they asked the old AWS search API: "strikes within
this distance of this point, in the last 30 minutes, up to now", every 15 seconds. In
`src/api/data.ts` that request is now answered on the phone instead of by a server, so nothing
above the API layer knows the storm is simulated.

1. **The recording.** `src/simulation/storm.json` holds the 319 cloud-to-ground strikes of a
   storm near Greeley, Colorado, on 2023-06-30, about 71 minutes long. Each strike is stored as
   seconds since the storm's first strike and metres east and north of the storm's centre, so
   the real coordinates and dates are gone. `scripts/build-storm.js` rebuilds it from the CSV in
   `scripts/data/`.
2. **Placing it.** When the first request comes in, `placeStrikes` in
   `src/simulation/replay.ts` places every strike around that point:
   - **Where:** the storm's centre starts 45 km west and drifts 25 km east over the replay, so it
     crosses you; each strike keeps its own offset from the centre, so the storm keeps its shape.
   - **When:** the 71 minutes are compressed into 30, and the session starts 8 storm-minutes in.
     The earlier strikes get times before the app opened, so the first request returns a storm
     already in progress, as the real server would have.
3. **The clock.** `nowSeconds()` (`src/shared/time.ts`) follows a virtual clock that starts with
   the session and runs `EXPO_PUBLIC_SIM_SPEED` times faster. The strike window, strike expiry,
   marker fading and the countdown all read it, so they stay in step with the storm.
4. **Answering.** `searchStrikes` filters the placed strikes for the request: within the
   distance, between `now - secondsAgo` and `now`, newest first, at most 200.

The session lives in memory only (`src/simulation/session.ts`): each launch starts a fresh
storm, and a new one also starts once a storm and its countdown are over. Tests in
`src/simulation/__tests__/` pin the schedule above.

## The original production backend (retired)

Before this standalone version, the app ran on a production AWS backend that we designed,
built and operated. That backend has been retired and its code isn't in this repo. The
simulation here answers the same API calls the app made, so everything above the data
layer works exactly as it did against the live system.

```mermaid
flowchart LR
  A[Aeris Weather<br/>lightning feed] -->|Python poller| B[(Amazon S3)]
  B -->|ObjectCreated event| C[Lambda · Python]
  C -->|Lambda destination| D[Lambda · TypeScript]
  D --> E[(Amazon OpenSearch)]
  H[Mobile app] -->|/search/...| I[API Gateway] --> J[Lambda · search] --> E
  H -->|/device, /location| K[API Gateway] --> L[(Amazon DynamoDB)]
```

### Getting lightning data in

A Python poller continually pulled new cloud-to-ground strikes from the Aeris
Weather (now Xweather) lightning API and dropped each batch into a versioned **Amazon S3**
bucket. The upload fired an **S3 event**, which triggered a Python **AWS Lambda** to read
that exact file version. Its output went through a **Lambda destination** to a TypeScript
Lambda, which turned the vendor's terse format into clean strike records. Each record got
an ID built from its time and position, so a strike that showed up in two overlapping polls
was stored only once. The records were bulk-loaded into **Amazon OpenSearch Service**.

Strikes are only useful for about half an hour, so each 30-minute window got its own
index, and an OpenSearch lifecycle policy deleted indexes after three hours. The cluster
stayed small and fast without any cleanup jobs.

We also prototyped a free alternative to the paid feed: NOAA's MRMS lightning products,
such as cloud-to-ground strike density and the probability of lightning in the next 30
minutes. These come as **GRIB2**, the World Meteorological Organization's binary format
(GRIB itself dates from the 1980s), which is nothing like JSON. A file of about 50 KB unpacks into a grid of roughly 3,500 × 7,000 cells
covering the whole continental US. Its longitudes run from 0 to 360 degrees instead of
-180 to 180, and "no data" is marked with a sentinel value of -99900. We decoded the files
in Python with `pygrib`, cut the grid down to a box around each venue, dropped the empty
cells, and converted longitudes. The result was a short list of JSON points in the same shape
as our strike records. That meant the data could go into the same index and through the same API
without any change to the app.

### Answering the app

Every 15 seconds the app called the search API, for example
`GET /search/strikes/distance?lat=…&lon=…&distanceKm=…&secondsAgo=…`. **Amazon API
Gateway** sent every `/search/*` path through one proxy route to a TypeScript Lambda. The
Lambda read the path, built the matching OpenSearch query (strikes within this radius in
the last N seconds, or the nearest venues), and returned the results as JSON. Adding a new
kind of search meant adding one query-builder function.

Device registrations, venues and follow settings lived in **Amazon DynamoDB** behind a
second API Gateway. That API had no Lambdas at all: API Gateway talked to DynamoDB
directly, using mapping templates generated for each data model. Calls needed an API key
and were limited by a usage plan with rate throttling and a daily quota.

### Security and operations

Each DynamoDB table and each operation had its own narrowly scoped **IAM** role that only
API Gateway could assume. The OpenSearch domain required HTTPS, was encrypted at rest and
between nodes, and used fine-grained access control. The Lambdas signed their OpenSearch
requests with AWS SigV4 credentials, so no passwords lived in code. The whole stack was
defined in **AWS CDK** (TypeScript) as separately deployable stacks, and we deployed with
short-lived **IAM Identity Center (SSO)** credentials. The app and the Lambdas shared one
TypeScript module for types, distance maths and safety thresholds, so "10 miles away"
meant the same thing on the server and the phone. App builds went to testers through
**Expo EAS** and **TestFlight**.

The first version was built on **AWS Amplify** with **AppSync** GraphQL subscriptions
pushing strikes to the app. We moved to OpenSearch once fast radius searches over
high-volume, short-lived data became the main job. Our storm replay scripts, which moved a
recorded storm in space and time to play it over any venue for testing and demos, are the
direct ancestor of the simulation in this app.
