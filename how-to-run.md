# Running it

What the app is and how it works: see the [readme](readme.md).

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
  `npx expo start --tunnel`. On an iPhone, Expo Go and the terminal must be signed in to your own Expo account.
- **On a simulator:** press `i` for the iOS Simulator or `a` for the Android emulator.

In demo mode the app places you in downtown Denver without asking for your location. To use your real position instead, set
`EXPO_PUBLIC_DEMO_MODE=false` (see [Settings](#settings)) and allow location access when asked.

## Settings

Settings are `EXPO_PUBLIC_*` environment variables, read in `src/config.ts` when the app is
bundled. Restart with `npx expo start --clear` after changing one.

| Variable                                             | Default | What it does                                                                                                                                       |
| ---------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_SIM_SPEED`                              | `3`     | How much faster than real time the storm and the countdown run. `1` is real time; `10` runs a whole storm, countdown included, in about 5 minutes. |
| `EXPO_PUBLIC_DEMO_MODE`                              | `true`  | Places you in downtown Denver and shows the Demo Mode tag. With `false` the app uses your real position, and the storm replays around it.          |
| `EXPO_PUBLIC_REFRESH_API_TIMER_INTERVAL_SECONDS`     | `15`    | How often the app asks for strikes.                                                                                                                |
| `EXPO_PUBLIC_MINUTES_OF_HISTORICAL_STRIKES`          | `30`    | The strike window around a picked facility.                                                                                                        |
| `EXPO_PUBLIC_MINUTES_OF_HISTORICAL_STRIKES_BIG_VIEW` | `30`    | The strike window around you before a facility is picked.                                                                                          |
| `EXPO_PUBLIC_ENABLE_LOGGING`                         | `false` | Logs the strike counts and countdown restarts.                                                                                                     |

For example, to watch a whole storm quickly:

```bash
EXPO_PUBLIC_SIM_SPEED=10 npx expo start --clear
```

## Checks

```bash
npx jest
npx tsc --noEmit
npm run format:check
```
