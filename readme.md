# Lightning Proximity Alert

**Lightning Proximity Alert** tells individuals as well as the people running an outdoor venue when lightning is getting
close enough to seek shelter, and--importantly--explicitly when it is safe to go back out.  This saves you from reading a general weather app and trying to keep track of the nearby strikes and timings in your head.  

<p align="center">
  <img src="docs/media/storm.gif" width="260" alt="The app replaying a storm: strikes move in from the west and the status changes as they get closer">
</p>

The app applies the National Weather Service's (NWS) simple safety rule: when lightning strikes within 10 miles, everyone takes
shelter, and it is only safe to go back out once 30 minutes have passed without another nearby strike. It plots
cloud-to-ground strikes on a map around your location, counts the strikes within 10
and 20 miles over the last 30 minutes, and shows one clear status:

## See it

![Four stages of the storm side by side: All Clear, Prepare to Shelter, Shelter Immediately with the countdown running, and All Clear again](docs/media/storm-stages.png)

### What you will see

The storm starts as soon as the app opens, running at 3× realy time speed.

| T+ (min:sec) | What happens                                                                                                          |
| ------------ | --------------------------------------------------------------------------------------------------------------------- |
| 0:00         | The storm is already on the map to the west. Status **All Clear**.                  |
| about 0:45   | Strikes within 20 miles: **Prepare to Shelter**. 
| about 2:43   | A strike within 10 miles: **Shelter Immediately**, and the 30:00 countdown starts. Each new close strike restarts the countdown. |
| about 16:00  | The countdown runs out: **All Clear** again.                                                                          |
Pick a venue from **Show Locations** to move the 10- and 20-mile rings to it. Quitting the app
and opening it again starts a fresh storm; switching away and back carries on the same one.

**Want to run it yourself?** See [`how-to-run.md`](how-to-run.md). The app's rules (distance bands,
statuses, the countdown, the map, the storm replay) are written up in [`spec.md`](spec.md).

## How it works, end to end

There are three parts:

1. **A lightning data pipeline on AWS.** Strikes from a federal lightning feed (GRIB format) were transformed to JSON, cleaned,
   de-duplicated and loaded into Amazon DynamoDB on a continuous basis (this demo uses a replay of a storm that hit Greeley, Colorado, in the summer of 2023).
2. **APIs.** An AWS search API (API Gateway and a Lambda) answered queries for
   strikes near a location. A second API kept devices, venues and follow
   settings in DynamoDB.
3. **The app** (React Native with Expo). Using geofencing within Apple's ecosystem it would respond to events whenever a user entered an actual storm area, or a storm moved into their area. This model allowed registering areas of interest with Apple to be notified for any subscribed users without tracking the user's location directly. This demo queries every 15 seconds for the last 30
   minutes of strikes near your location, sorted them into the 10-
   and 20-mile bands on the phone, and set the status and countdown. Users could follow venues. For example you may want to track the environment near your child's outdoor sporting event.

The details of the backend are in
[The original production backend](#the-original-production-backend-retired) below.

## How the simulated storm works

The app's screens ask for strikes exactly as they asked the old AWS search API: recent strikes
near a location. In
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
4. **Answering.** `searchStrikes` returns the recent strikes near the requested location,
   newest first, at most 200.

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
  A[NOAA MRMS<br/>lightning feed · GRIB2] --> B[(Amazon S3)]
  B --> C[Lambda · Python]
  C -->|JSON records| E[(Amazon DynamoDB<br/>strikes)]
  H[Mobile app] -->|/search/...| I[API Gateway] --> J[Lambda · search] --> E
  H -->|/device, /location| K[API Gateway] --> L[(Amazon DynamoDB<br/>devices, venues, follows)]
```

### Getting lightning data in

Lightning data came from NOAA's MRMS products, published as **GRIB2**, the World Meteorological
Organization's binary format. The files landed in **Amazon S3**, and continuously running **AWS
Lambda** functions converted them to JSON records and loaded them into **Amazon DynamoDB**.

### Answering the app

While geofenced within a storm area the app polled the search API for strikes near a location. **Amazon API
Gateway** sent every `/search/*` path through one proxy route to a TypeScript Lambda. The
Lambda read the path, looked up the strikes near that location in DynamoDB, and returned them as JSON. Adding a new
kind of search meant adding one query-builder function.

Once the storm passed polling stopped and the app would wait to be awakened by the geofencing service the next time a storm arrived at the user or followed location or the user moved into a storm area.

### Security and operations

The device and venue API was secured with API keys, rate limits and least-privilege **IAM** roles.
The whole stack was defined as code in **AWS CDK** (TypeScript) and deployed with short-lived
credentials. The app and the Lambdas shared one
TypeScript module for types, distance maths and safety thresholds, so "10 miles away"
meant the same thing on the server and the phone. App builds went to testers through
**Expo EAS** and **TestFlight**.