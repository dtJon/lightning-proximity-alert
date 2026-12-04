# Lightning Proximity Alert

A React Native (Expo) app that warns you when lightning is getting close. It plots
cloud-to-ground strikes on a map around you or a followed venue and switches between
**All Clear**, **Prepare to Shelter** (strikes within 20 miles) and **Shelter Immediately**
(strikes within 10 miles). It then counts down the standard 30 minutes after the last nearby
strike before it gives the all-clear.

The app was originally built against a live AWS backend fed by a commercial lightning
data feed and tested through TestFlight. This version runs with **no backend at all**: it
replays a real recorded thunderstorm around whoever opens it, so it can be run in Expo Go
anywhere, any day.

## Running it

_(Instructions land with the Expo upgrade; see the project checklist.)_

## How the simulated storm works

_(Lands with the simulation layer.)_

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
