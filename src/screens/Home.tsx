import React, { useState, useEffect, useContext, useRef } from "react";
import {
  Image,
  Text,
  StyleSheet,
  View,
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
  getLocationFollows,
  nowSeconds,
  createDemoStrikes,
} from "../api/index";

import * as config from "../config";
import { isStormNear } from "../rules/status";

import LocationContext from "../context/location";

export default function App() {
  const [loading, setloading] = useState<boolean>(true);
  const [, setErrorMsg] = useState<string>("");
  const refreshApiTimer = useRef<ReturnType<typeof setInterval>[]>([]);
  const lastTimestamp = useRef<number>(0);
  // The facility list shows while the sky is clear and closes by itself the
  // first time a storm comes within 20 miles, to show the status overlay.
  const [isShow, setIsShow] = useState<boolean>(true);
  const closedForStorm = useRef<boolean>(false);
  const historicalStrikesMinutes = useRef<number>(
    config.minutesOfHistoricalStrikesBigView,
  );

  const [initialRegion, setInitialRegion] = useState<IRegion>();
  const [showsUserLocation, setShowsUserLocation] = useState<boolean>(
    !config.demoMode,
  );

  // Context data
  const {
    setAllLocations,
    currentLocation,
    setCurrentStrikes,
    setLocationFollows,
    getOrCreateDevice,
    targetLocation,
    setTargetLocation,
    safetyStatus,
  } = useContext(LocationContext);

  useEffect(() => {
    if (!closedForStorm.current && isStormNear(safetyStatus)) {
      closedForStorm.current = true;
      setIsShow(false);
    }
  }, [safetyStatus]);

  const userLocation = useRef<ICoords | undefined>(undefined);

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
      (x) => !clearedTimers.includes(x),
    );

    console.log(
      "STOPPED Api Timers:",
      clearedTimers,
      "remaining timers",
      refreshApiTimer.current,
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

      getOrCreateDevice().then(loadLocationFollows);

      // The event is not triggered on cold start since the change has already taken place
      // therefore we need to call it manually.
      onAppStateChange(AppState.currentState ?? "active");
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
          currentLocation,
        );
      }
    }

    console.log("Watching strikes due to currentLocation change");
    watchStrikes();
  }, [currentLocation]);

  const getStrikes = async (
    location: ICoords | undefined,
    minutesOfHistoricalStrikes: number,
    distanceInMeters: number,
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

      console.log("strikes", strikes.length, currentLocation?.name);
      if (strikes.length) {
        // Keep getting strikes since the last result until there are no results.
        lastTimestamp.current = strikes[strikes.length - 1].timestamp;
      } else if (config.demoMode && currentLocation && currentLocation.name) {
        console.log(
          "Since we are in demo mode, creating strikes for this location ",
          currentLocation.name,
        );
        createDemoStrikes(currentLocation.point);
      }

      setCurrentStrikes(
        location,
        strikes,
        now - historicalStrikesMinutes.current * 60,
      );
    };

    await fetchStrikes();

    refreshApiTimer.current.push(
      setInterval(fetchStrikes, config.refreshApiTimerIntervalSeconds * 1000),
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
        INITIAL_DIAMETER_IN_METERS,
      );
    } else if (currentLocation) {
      getStrikes(
        currentLocation.point,
        config.minutesOfHistoricalStrikes,
        BOUNDING_WIDTH_METERS,
      );
    }
  };

  const initializeLocation = async () => {
    console.log("initializePage");

    try {
      let coords: ICoords;
      if (config.demoMode) {
        coords = { ...config.demoPosition };
      } else {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          setErrorMsg("Permission to access location was denied");
          return;
        }

        // Get users current location
        const currentPosition = await Location.getCurrentPositionAsync({});
        coords = toLatLon(currentPosition.coords);
      }

      if (coords) {
        console.log(
          "Watching strikes on init page due to device location",
          coords,
        );
        userLocation.current = coords;
        // Open at the facility zoom so the storm around you is easy to see
        // (the original opened 300 miles across). The search still covers
        // INITIAL_DIAMETER_IN_METERS.
        setInitialRegion(createRegion(coords, BOUNDING_WIDTH_METERS));
        watchStrikes();
      }

      const locations = await searchLocations(coords);

      if (userLocation.current) {
        const locationsByProximity = locations
          .map((siteLocation) => ({
            distanceInMeters: Math.floor(
              getDistanceInMeters(siteLocation, userLocation.current!),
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

  const loadLocationFollows = async () => {
    const locationFollows = await getLocationFollows();
    setLocationFollows(locationFollows);
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <View>
          <Image
            source={require("../../assets/icon.png")}
            resizeMode="contain"
          />
        </View>
      ) : (
        <View style={StyleSheet.absoluteFill}>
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
        </View>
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
  showLocations: {
    width: "100%",
    height: 30,
    backgroundColor: "#501471",
    justifyContent: "center",
    alignItems: "center",
  },
});
