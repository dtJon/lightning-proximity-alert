import React, { createContext, useRef, useState } from "react";
import {
  IDevice,
  FollowType,
  ICoords,
  ILocation,
  INearMidFar,
  IStrike,
  getOrCreateDevice,
  ISiteLocation,
  ILocationFollow,
  saveLocationFollows,
  getDistanceInMeters,
  INNER_CIRCLE_RADIUS,
  OUTER_CIRCLE_RADIUS,
  SafetyStatus,
  StatusConfig,
  Statuses,
} from "../api/index";
import { nowSeconds } from "../shared/time";
import * as config from "../config";

const COUNTDOWN_DURATION_MINUTES = 30;
const COUNTDOWN_DURATION_SECONDS = COUNTDOWN_DURATION_MINUTES * 60;

const log = (...args: any[]) => {
  if (!config.enableLogging) {
    return;
  }
  console.log(...args);
};

export type LocationContextType = {
  getOrCreateDevice: () => Promise<IDevice>;
  device: IDevice | undefined;
  allLocations: ISiteLocation[];
  getIsLastNearStrikeId: (id: string) => boolean;
  nearStrikes: IStrike[];
  midStrikes: IStrike[];
  farStrikes: IStrike[];
  setLocationFollow: (locationFollow: ILocationFollow) => void;
  setLocationFollows: (locationFollows: ILocationFollow[]) => void;
  locationFollows: ILocationFollow[];
  setAllLocations: (callback: ILocation[]) => void;
  setCurrentStrikes: (
    location: ICoords,
    strikes: IStrike[],
    cutoffTimestamp: number,
  ) => void;
  selectedLocationCoords: ILocation[];
  currentLocation: ILocation | null | undefined;
  setCurrentLocation: (locationCoords: ILocation | null | undefined) => void;
  timerStarted: boolean;
  setTimerStarted: (timerStarted: boolean) => void;
  safetyStatus: SafetyStatus;
  currentSafetyStatusConfig: StatusConfig;
  getTotalFlashes: () => number;
  countdownText: string;
  targetLocation: ILocation | null;
  setTargetLocation: (locationCoords: ILocation | null) => void;
};

const LocationContext = createContext<LocationContextType>(null!);

const Provider = ({ children }: any) => {
  const demoFlashTimer = useRef<ReturnType<typeof setInterval> | undefined>(
    undefined,
  );
  const countdownTimer = useRef<ReturnType<typeof setInterval> | undefined>(
    undefined,
  );
  const countdownSeconds = useRef<number>(0);
  const doResetStrikes = useRef<boolean>(true);

  const [targetLocation, setTargetLocation] = useState<ILocation | null>(null);
  const [allLocations, setAllLocations] = useState<ISiteLocation[]>([]);
  const [locationFollows, setLocationFollows] = useState<ILocationFollow[]>([]);
  const [nearStrikes, setNearStrikes] = useState<IStrike[]>([]);
  const [midStrikes, setMidStrikes] = useState<IStrike[]>([]);
  const [farStrikes, setFarStrikes] = useState<IStrike[]>([]);
  const lastNearStrikeId = useRef<string>("");
  const _near = useRef<IStrike[]>([]);
  const _mid = useRef<IStrike[]>([]);
  const _far = useRef<IStrike[]>([]);
  const [device, setDevice] = useState<IDevice>();
  const [selectedLocationCoords, setSelectedLocationCoords] = useState<
    ILocation[]
  >([]);
  const [currentLocation, setCurrentLocation] = useState<
    ILocation | undefined | null
  >();
  const [timerStarted, setTimerStarted] = useState<boolean>(false);
  const [safetyStatus, setSafetyStatus] = useState<SafetyStatus>(
    SafetyStatus.DEFAULT,
  );

  const [countdownText, setCountdownText] = useState<string>("");

  const formatTime = (timeInSeconds: any) => {
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = timeInSeconds % 60;
    return `${minutes.toString().padStart(2, "0")}:${seconds
      .toString()
      .padStart(2, "0")}`;
  };

  const restartCountdown = (lastTimestamp: number) => {
    log("Restarting Countdown");
    clearCountdownTimer();
    // Recomputed from the clock on every tick, so it stays right when timers
    // run late and when the simulated storm runs faster than real time.
    const remaining = () =>
      COUNTDOWN_DURATION_SECONDS - (nowSeconds() - lastTimestamp);
    countdownSeconds.current = remaining();
    setCountdownText(formatTime(Math.max(0, countdownSeconds.current)));
    countdownTimer.current = setInterval(() => {
      countdownSeconds.current = remaining();
      if (countdownSeconds.current <= 0) {
        clearInterval(countdownTimer.current);
        setCountdownText("");
        // The latest near strike is now 30 minutes old: expire it and the rest.
        setDistanceRefsAndStates(
          null,
          nowSeconds() - COUNTDOWN_DURATION_SECONDS,
        );
        return;
      }
      setCountdownText(formatTime(countdownSeconds.current));
    }, 1000);
  };

  const clearCountdownTimer = () => {
    if (countdownTimer.current) {
      clearInterval(countdownTimer.current);
    }

    countdownSeconds.current = 0;
    setCountdownText("");
  };

  const between = ({ timestamp }: IStrike, min: number, max: number) =>
    timestamp >= min && timestamp < max;

  const dataToShare: LocationContextType = {
    targetLocation,
    setTargetLocation: (locationCoords: ILocation | null) => {
      setTargetLocation(locationCoords);
    },
    getOrCreateDevice: async (): Promise<IDevice> => {
      if (!device) {
        const dev = await getOrCreateDevice();
        setDevice(dev);
        return dev;
      }
      return device;
    },
    device,
    getIsLastNearStrikeId: (id: string) => {
      return lastNearStrikeId.current === id;
    },
    selectedLocationCoords,
    allLocations,
    nearStrikes: nearStrikes,
    midStrikes: midStrikes,
    farStrikes: farStrikes,
    getTotalFlashes: () => {
      return nearStrikes.length + midStrikes.length + farStrikes.length;
    },
    countdownText,
    locationFollows,
    currentLocation,
    timerStarted,
    setTimerStarted: (timerStarted: boolean) => {
      setTimerStarted(timerStarted);
    },
    setCurrentLocation: (locationCoords: ILocation | null | undefined) => {
      doResetStrikes.current = true;
      setCurrentLocation(locationCoords);
      if (!locationCoords) {
        fullStop();
      }
    },
    safetyStatus,
    currentSafetyStatusConfig: Statuses[safetyStatus],
    setLocationFollows: setLocationFollows,
    setLocationFollow: (locationFollow: ILocationFollow) => {
      const selectedLocationFollows = locationFollows.filter(
        (p) =>
          p.followType !== FollowType.NEVER &&
          p.location.id !== locationFollow.location.id,
      );

      if (locationFollow.followType !== FollowType.NEVER) {
        selectedLocationFollows.push(locationFollow);
      }

      const selectedLocationPromises = selectedLocationFollows.map(
        (dlf) => dlf.location,
      );
      Promise.all(selectedLocationPromises).then((locations) => {
        const slc = locations.map((loc) => loc!);
      });

      setLocationFollows(selectedLocationFollows);

      saveLocationFollows(selectedLocationFollows);
    },
    setAllLocations: (locs: any) => {
      setAllLocations(locs);
    },
    setCurrentStrikes: (
      location: ICoords,
      strikes: IStrike[],
      cutoffTimestamp: number,
    ) => {
      if (doResetStrikes.current === true) {
        resetLocalStrikes();
        doResetStrikes.current = false;
        clearCountdownTimer();
      }

      const newStrikes = parseStrikeDistances(location, strikes);

      setDistanceRefsAndStates(newStrikes, cutoffTimestamp);
    },
  };

  const _getNearMidFarLogObject = (nearMidFar: any) => {
    return {
      near: nearMidFar.near.length || 0,
      mid: nearMidFar.mid.length || 0,
      far: nearMidFar.far?.length || 0,
    };
  };

  const setSafetyStatusByStrikes = (strikes: INearMidFar) => {
    log("Strikes", _getNearMidFarLogObject(strikes));
    if (strikes.near.length > 0) {
      const { timestamp: lastNearStrikeTimestamp, id } = strikes.near.sort(
        (a, b) => b.timestamp - a.timestamp,
      )[0];

      if (id != lastNearStrikeId.current) {
        lastNearStrikeId.current = id;
      }

      const now = nowSeconds();
      log({
        now,
        lastNearStrikeTimestamp,
        diff: now - lastNearStrikeTimestamp,
      });
      setSafetyStatus(SafetyStatus.SHELTER_IMMEDIATELY);
      restartCountdown(lastNearStrikeTimestamp);
    } else if (strikes.mid.length > 0) {
      setSafetyStatus(SafetyStatus.PREPARE_TO_SHELTER);
    } else if (strikes.mid.length == 0 && strikes.near.length == 0) {
      setSafetyStatus(SafetyStatus.ALL_CLEAR);
    }
  };

  const setStrikeStates = ({ near, mid, far }: INearMidFar) => {
    setNearStrikes(near);
    setMidStrikes(mid);
    setFarStrikes(far);
  };

  const setDistanceRefsAndStates = (
    strikes: INearMidFar | null,
    timestampCutOff: number,
  ) => {
    const nears = strikes?.near || [];
    const mids = strikes?.mid || [];
    const fars = strikes?.far || [];

    const near = dedupeAndExpireStrikes(_near.current, nears, timestampCutOff);
    const mid = dedupeAndExpireStrikes(_mid.current, mids, timestampCutOff);
    const far = dedupeAndExpireStrikes(_far.current, fars, timestampCutOff);

    _near.current = near;
    _mid.current = mid;
    _far.current = far;

    setStrikeStates({ near, mid, far });

    setSafetyStatusByStrikes({ near, mid, far });

    return { near, mid, far };
  };

  const fullStop = () => {
    setSafetyStatus(SafetyStatus.DEFAULT);
    clearCountdownTimer();
    setCountdownText("");
    _clearDemoFlashTimer();
    setTimerStarted(false);
  };

  const parseStrikeDistances = (
    location: ICoords,
    strikes: IStrike[],
  ): INearMidFar => {
    const near = new Array<IStrike>();
    const mid = new Array<IStrike>();
    const far = new Array<IStrike>();

    // Sort so that the nearest is last
    const strikeCoords = strikes
      .map(({ point, timestamp, id }) => {
        const distanceMeters = getDistanceInMeters(point, location);
        return {
          point,
          timestamp,
          id,
          distanceMeters,
          lat: point.lat,
          lon: point.lon,
        };
      })
      .sort((a, b) => b.distanceMeters - a.distanceMeters);

    let newNearFlashesCount = 0;

    strikeCoords.forEach((strike) => {
      if (strike.distanceMeters < INNER_CIRCLE_RADIUS) {
        newNearFlashesCount++;
        near.push(strike);
      } else if (strike.distanceMeters < OUTER_CIRCLE_RADIUS) {
        mid.push(strike);
      } else {
        far.push(strike);
      }
    });

    return { near, mid, far };
  };

  function dedupeAndExpireStrikes(
    existingStrikes: IStrike[],
    newStrikes: IStrike[],
    timestampCutOff: number,
  ) {
    const oldStrikes = existingStrikes.filter(
      ({ timestamp }) => timestamp > timestampCutOff,
    );

    if (oldStrikes.length !== existingStrikes.length) {
      log(
        "Expired Strikes",
        existingStrikes.length - oldStrikes.length,
        existingStrikes.filter(({ timestamp }) => timestamp <= timestampCutOff),
      );
    }

    if (newStrikes.length <= 0) {
      return oldStrikes;
    }

    const prunedAndDedupedStrikes = [...oldStrikes, ...newStrikes].filter(
      (value, index, self) =>
        index === self.findIndex((t) => t.id === value.id),
    );

    return prunedAndDedupedStrikes;
  }

  const _clearDemoFlashTimer = () => {
    if (demoFlashTimer.current) {
      clearInterval(demoFlashTimer.current);
    }
  };

  const resetLocalStrikes = () => {
    log("resetLocalStrikes");
    _near.current = [];
    _mid.current = [];
    _far.current = [];
  };

  return (
    <LocationContext.Provider value={dataToShare}>
      {children}
    </LocationContext.Provider>
  );
};

export default LocationContext;
export { Provider };
