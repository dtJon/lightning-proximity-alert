import React, { useState, useEffect, useContext, useRef } from "react";
import {
  Image,
  Text,
  StyleSheet,
  View,
  SafeAreaView,
  AppState,
  TouchableOpacity,
} from "react-native";
import { Map } from "../components/controls/Map";
import * as Location from "expo-location";
import ControlButtons from "../components/controls/ControlButtons";
import BottomPopup from "../components/popup/BottomPopup";
import {
  ILocation,
  searchLocations,
  searchStrikesByCoordinates,
  BOUNDING_WIDTH_METERS,
  MILE_IN_METERS,
  createRegion,
  getDistanceInMeters,
  IRegion,
  toLatLon,
  ICoords,
  IDevice,
  getLocationFollows,
  nowSeconds,
  createDemoStrikes,
} from "../api/index";

import * as config from "../../app.config";

import LocationContext from "../context/location";

import { registerForPushNotificationsAsync } from "../api/notifications";
import * as Notifications from "expo-notifications";

export default function App() {
  const [loading, setloading] = useState<boolean>(true);
  const [, setErrorMsg] = useState<string>("");
  const refreshApiTimer = useRef<NodeJS.Timer[]>([]);
  const lastTimestamp = useRef<number>(0);
  const [isShow, setIsShow] = useState<boolean>(true);
  const historicalStrikesMinutes = useRef<number>(
    config.minutesOfHistoricalStrikesBigView
  );

  const [initialRegion, setInitialRegion] = useState<IRegion>();
  const [showsUserLocation, setShowsUserLocation] = useState<boolean>(true);

  const [expoPushToken, setExpoPushToken] = useState<
    Notifications.ExpoPushToken | undefined
  >();
  const [notification, setNotification] =
    useState<Notifications.Notification>();
  const notificationListener = useRef<Notifications.Subscription>();
  const responseListener = useRef<Notifications.Subscription>();

  // Context data
  const {
    setAllLocations,
    currentLocation,
    setCurrentStrikes,
    setLocationFollows,
    getOrCreateDevice,
    targetLocation,
    setTargetLocation,
  } = useContext(LocationContext);

  const userLocation = useRef<ICoords>();

  const INITIAL_DIAMETER_IN_METERS = MILE_IN_METERS * 300;

  const [appState, setAppState] = useState<string | null>(null);

  const stopApiTimers = () => {
    // Make a copy in case something is added to the array while we're clearing
    const clearedTimers = [...refreshApiTimer.current].map((apiTimer) => {
      console.log("clearing interval", apiTimer);
      clearInterval(apiTimer);
      return apiTimer;
    });

    // Remove the cleared timers from the array
    refreshApiTimer.current = refreshApiTimer.current.filter(
      (x) => !clearedTimers.includes(x)
    );

    console.log(
      "STOPPED Api Timers:",
      clearedTimers,
      "remaining timers",
      refreshApiTimer.current
    );
  };

  const onAppStateChange = (state: string) => {
    console.log(`onAppStateChange: appState from ${appState} to ${state}`);
    // cold start
    if (appState === null) {
    }
    // come to foreground from background
    else if (appState.match(/inactive|background/) && state === "active") {
      // See if anything changed while in the background
      console.log("Resuming watchStrikes due to return from background");
      watchStrikes();
    } else if (state.match(/inactive|background/)) {
      // Stop timer when going to background as the timerid is lost on return
      // and it will keep running
      stopApiTimers();
    }
    setAppState(state);
  };

  useEffect(() => {
    const listener = AppState.addEventListener("change", onAppStateChange);

    if (appState === null) {
      console.log("useEffect appState === null");

      initializeLocation();

      getOrCreateDevice().then((device) => {
        initializeDeviceNotifications(device);
      });

      // The event is not triggered on cold start since the change has already taken place
      // therefore we need to call it manually.
      onAppStateChange(AppState.currentState);
    }

    return listener.remove;
  }, [appState]);

  useEffect(() => {
    if (!currentLocation) {
      console.log("currentLocation is null, returning");
      return;
    }

    lastTimestamp.current = 0;

    if (currentLocation) {
      setShowsUserLocation(false);
      if (currentLocation.id) {
        setTargetLocation(currentLocation);
        console.log(
          "Watching strikes due to currentLocation change: ",
          currentLocation
        );
      }
    }

    console.log("Watching strikes due to currentLocation change");
    watchStrikes();
  }, [currentLocation]);

  const getStrikes = async (
    location: ICoords | undefined,
    minutesOfHistoricalStrikes: number,
    distanceInMeters: number
  ) => {
    stopApiTimers();
    console.log("clearing timers in getStrikes", refreshApiTimer.current);

    if (!location) return;

    historicalStrikesMinutes.current = minutesOfHistoricalStrikes;

    lastTimestamp.current = 0;

    const fetchStrikes = async () => {
      // Default to X minutes ago for the first call, depending on the size of the map
      const now = nowSeconds();
      if (lastTimestamp.current === 0) {
        lastTimestamp.current = now - minutesOfHistoricalStrikes * 60;
      }

      const strikes = await searchStrikesByCoordinates({
        secondsAgo: historicalStrikesMinutes.current * 60,
        distanceKm: distanceInMeters / 1000,
        ...location,
      });

      console.log(
        "strikes",
        strikes.length,
        config.demoMode,
        currentLocation!!,
        currentLocation?.name,
        process.env
      );
      if (strikes.length) {
        // Keep getting strikes since the last result until there are no results.
        lastTimestamp.current = strikes[strikes.length - 1].timestamp;
      } else if (config.demoMode && currentLocation && currentLocation.name) {
        console.log(
          "Since we are in demo mode, creating strikes for this location ",
          currentLocation.name
        );
        createDemoStrikes(currentLocation.point);
      }

      setCurrentStrikes(
        location,
        strikes,
        now - historicalStrikesMinutes.current * 60
      );
    };

    await fetchStrikes();

    refreshApiTimer.current.push(
      setInterval(fetchStrikes, config.refreshApiTimerIntervalSeconds * 1000)
    );
  };

  const watchStrikes = async () => {
    console.log("watchStrikes", {
      currentLocation,
      userLocation: userLocation.current,
    });

    if (!currentLocation && userLocation.current) {
      getStrikes(
        userLocation.current,
        config.minutesOfHistoricalStrikesBigView,
        INITIAL_DIAMETER_IN_METERS
      );
    } else if (currentLocation) {
      getStrikes(
        currentLocation.point,
        config.minutesOfHistoricalStrikes,
        BOUNDING_WIDTH_METERS
      );
    }
  };

  const initializeLocation = async () => {
    console.log("initializePage");

    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Permission to access location was denied");
        return;
      }

      // Get users current location
      const currentPosition = await Location.getCurrentPositionAsync({});
      let coords = toLatLon(currentPosition.coords);

      if (coords) {
        console.log(
          "Watching strikes on init page due to device location",
          coords
        );
        userLocation.current = coords;
        setInitialRegion(createRegion(coords, INITIAL_DIAMETER_IN_METERS));
        watchStrikes();
      }

      const locations = await searchLocations(coords);

      if (userLocation.current) {
        const locationsByProximity = locations
          .map((siteLocation) => ({
            distanceInMeters: Math.floor(
              getDistanceInMeters(siteLocation, userLocation.current!)
            ),
            siteLocation,
          }))
          .sort((a, b) => a.distanceInMeters - b.distanceInMeters);
        setAllLocations(locationsByProximity.map((p) => p.siteLocation));
      } else {
        setAllLocations(locations);
      }

      setloading(false);
    } catch (exc) {
      console.error("Error", exc);
    }
  };

  useEffect(() => {
    stopApiTimers();
  }, []);

  const initializeDeviceNotifications = async (device: IDevice) => {
    const locationFollows = await getLocationFollows();
    setLocationFollows(locationFollows);

    return;
    const token = await registerForPushNotificationsAsync();
    console.log("expoPushToken", token, "deviceId", device.id);
    setExpoPushToken(token);

    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log(
          "Notification Received",
          JSON.stringify(notification, null, 2)
        );
        setNotification(notification);
      });

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        console.log("Notification Response Received", response);
      });

    return () => {
      if (notificationListener.current)
        Notifications.removeNotificationSubscription(
          notificationListener.current
        );

      if (responseListener.current)
        Notifications.removeNotificationSubscription(responseListener.current);
    };
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <SafeAreaView>
          <Image
            source={require("../../assets/icon.png")}
            resizeMode="contain"
          />
        </SafeAreaView>
      ) : (
        <SafeAreaView style={{ flex: 1 }}>
          <Map
            historicalStrikesMinutes={historicalStrikesMinutes.current}
            initialRegion={initialRegion!}
            showsUserLocation={showsUserLocation}
            userLocation={userLocation.current}
            targetLocation={targetLocation}
            styles={styles}
          ></Map>

          <ControlButtons />
          <TouchableOpacity
            style={styles.showLocations}
            onPress={() => {
              setIsShow(!isShow);
            }}
          >
            <Text style={{ color: "#fff" }}> Show Locations </Text>
          </TouchableOpacity>
          <BottomPopup
            show={isShow}
            title={"Select Facility"}
            animationType={"fade"}
            closePopup={() => {
              setIsShow(false);
            }}
            haveOutsideTouch={true}
          />
        </SafeAreaView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mapHeaderInfoR: {
    position: "absolute",
    color: "black",
    top: 10,
    right: 10,
    textShadowColor: "black",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 1,
    shadowOpacity: 0.5,
  },
  mapHeaderInfoL: {
    position: "absolute",
    backgroundColor: "red",
    color: "white",
    top: 10,
    left: 10,
    padding: 3,
  },
  locationNameContainer: {
    padding: 10,
    backgroundColor: "#501471",
  },
  currentLocationText: {
    textAlign: "center",
    alignItems: "center",
    color: "white",
  },
  map: {
    width: "100%",
    height: "100%",
  },
  mapPadding: { top: 0, left: 0, right: 0, bottom: 300 },
  showLocations: {
    width: "100%",
    height: 30,
    backgroundColor: "#501471",
    justifyContent: "center",
    alignItems: "center",
  },
});
