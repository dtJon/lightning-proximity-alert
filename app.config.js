module.exports = {
    "extra": {
        "eas": {
            "projectId": "bdf0ff1b-83c3-45ee-8153-f9300324b461"
        }
    },
    "android": {
        "package": "com.jonlind.strikealert"
    },
    "ios": {
        "bundleIdentifier": "com.jonlind.strikealert"
    },
    enableLogging: process.env.EXPO_PUBLIC_ENABLE_LOGGING || false,
    minutesOfHistoricalStrikesBigView: parseInt(process.env.EXPO_PUBLIC_MINUTES_OF_HISTORICAL_STRIKES_BIG_VIEW || 30),
    minutesOfHistoricalStrikes: parseInt(process.env.EXPO_PUBLIC_MINUTES_OF_HISTORICAL_STRIKES || 30),
    refreshApiTimerIntervalSeconds: parseInt(process.env.EXPO_PUBLIC_REFRESH_API_TIMER_INTERVAL_SECONDS || 15),
    demoMode: process.env.EXPO_PUBLIC_DEMO_MODE === "true" || true,
};