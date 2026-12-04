import React, { useRef, useContext } from "react";
import { View, Text, Image } from "react-native";
import MapView, { Circle, Marker } from "react-native-maps";
import {
  FollowType,
  ICoords,
  ILocation,
  IRegion,
  IStrike,
  createRegion,
  fitRegionAboveOverlay,
  toLatitudeLongitude,
  nowSeconds,
  INNER_CIRCLE_RADIUS,
  OUTER_CIRCLE_RADIUS,
  BOUNDING_WIDTH_METERS,
} from "../../api/index";

import * as config from "../../config";

import LocationContext from "../../context/location";
import { CONTROL_PANEL_HEIGHT } from "../layout";

interface IMapProperties {
  showsUserLocation: boolean;
  initialRegion: IRegion;
  userLocation: ICoords | undefined;
  historicalStrikesMinutes: number;
  targetLocation: ILocation | null;
  styles: any;
}

export const Map = ({
  styles,
  showsUserLocation,
  initialRegion,
  userLocation,
  targetLocation,
  historicalStrikesMinutes,
}: IMapProperties) => {
  const mapRef = useRef<MapView>(null!);
  const targetLocationRef = useRef<ILocation | null>(null);
  const mapHeight = useRef<number>(0);
  const mapReady = useRef<boolean>(false);

  // Keep the requested region centred in the part of the map above the panel.
  const fit = (region: IRegion) =>
    fitRegionAboveOverlay(region, mapHeight.current, CONTROL_PANEL_HEIGHT);

  const centreOnStart = () => {
    if (
      mapReady.current &&
      mapHeight.current > 0 &&
      !targetLocationRef.current &&
      initialRegion
    ) {
      mapRef.current?.animateToRegion(fit(initialRegion), 0);
    }
  };

  const {
    nearStrikes,
    midStrikes,
    farStrikes,
    allLocations,
    currentLocation,
    setCurrentLocation,
    currentSafetyStatusConfig,
    locationFollows,
    getIsLastNearStrikeId,
  } = useContext(LocationContext);

  if (
    targetLocation &&
    mapRef.current &&
    targetLocationRef.current !== targetLocation
  ) {
    targetLocationRef.current = targetLocation;
    mapRef.current.animateToRegion(
      fit(createRegion(targetLocation.point, BOUNDING_WIDTH_METERS)),
      2000,
    );
  }

  // Rings go around the picked facility, or around you until one is picked:
  // the status and counts are always for that point.
  const ringCentre = currentLocation?.point ?? userLocation;

  const getOpacityByAge = (timestamp: number): number => {
    const now = nowSeconds();
    const age = now - timestamp;
    const opacity =
      Math.max(0.1, 1 - age / (60 * config.minutesOfHistoricalStrikes)) + 0.3;

    return opacity < 1 ? opacity : 1;
  };

  const mapFlashMarkers = (strike: IStrike) => {
    const { id, point, timestamp } = strike;

    const markerImageResource = getIsLastNearStrikeId(id)
      ? require("../../../assets/strike_plot_20px-nearest.png")
      : require("../../../assets/strike_plot_20px.png");

    const opacity = getOpacityByAge(timestamp);

    return (
      <Marker
        key={id}
        tracksViewChanges={false}
        coordinate={toLatitudeLongitude(point)}
        onPress={() => {
          setCurrentLocation(strike);
        }}
      >
        <Image
          source={markerImageResource}
          style={{ height: 12, width: 12, opacity: opacity }}
        />
      </Marker>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      {currentLocation?.name ? (
        <View style={styles.locationNameContainer}>
          <Text style={styles.currentLocationText}>{currentLocation.name}</Text>
        </View>
      ) : null}
      <View
        style={{ flex: 1 }}
        onLayout={(e) => {
          mapHeight.current = e.nativeEvent.layout.height;
          centreOnStart();
        }}
      >
        <MapView
          onMapReady={() => {
            mapReady.current = true;
            centreOnStart();
          }}
          ref={mapRef}
          style={{ flex: 1 }}
          showsUserLocation={showsUserLocation}
          showsMyLocationButton={true}
          followsUserLocation={false}
          showsCompass={true}
          scrollEnabled={false}
          zoomEnabled={false}
          pitchEnabled={false}
          rotateEnabled={false}
          initialRegion={initialRegion}
        >
          {allLocations.map((siteLocation) => {
            const { id, name, point } = siteLocation;

            const dlf = locationFollows.find((p) => p.location.id === id);

            const pinColor =
              dlf?.followType === FollowType.ALWAYS
                ? "green"
                : dlf?.followType === FollowType.NEAR
                  ? "blue"
                  : "black";

            return (
              <Marker
                tracksViewChanges={true}
                key={id}
                coordinate={toLatitudeLongitude(point)}
                title={name}
                pinColor={pinColor}
                onCalloutPress={() => {
                  setCurrentLocation(siteLocation);
                }}
              />
            );
          })}
          {
            /* If they're at a gps location show "ME", if they touched a strike vs. a location
           show the "STRIKE" as a pin */
            userLocation ? (
              <Marker
                key="ME"
                coordinate={toLatitudeLongitude(userLocation)}
                pinColor="red"
              />
            ) : null
          }
          {currentLocation && !currentLocation.name ? (
            <Marker
              key="STRIKE"
              coordinate={toLatitudeLongitude(currentLocation.point)}
              pinColor="yellow"
            />
          ) : null}

          {farStrikes ? farStrikes.map(mapFlashMarkers) : null}
          {midStrikes ? midStrikes.map(mapFlashMarkers) : null}
          {nearStrikes ? nearStrikes.map(mapFlashMarkers) : null}

          {ringCentre
            ? [
                <Circle
                  key={"INNER_CIRCLE"}
                  center={toLatitudeLongitude(ringCentre)}
                  radius={INNER_CIRCLE_RADIUS}
                  strokeWidth={2}
                  strokeColor={"white"}
                  fillColor={currentSafetyStatusConfig.circleFill}
                />,
                <Circle
                  key={"OUTER_CIRCLE"}
                  center={toLatitudeLongitude(ringCentre)}
                  radius={OUTER_CIRCLE_RADIUS}
                  strokeWidth={1}
                  strokeColor="#00000090"
                  lineDashPattern={[5]}
                />,
              ]
            : null}
        </MapView>
        <Text style={styles.mapHeaderInfoR}>
          {historicalStrikesMinutes} minutes of historical strikes
        </Text>
        {config.demoMode ? (
          <Text style={styles.mapHeaderInfoL}>
            {config.simSpeed === 1
              ? "Demo Mode"
              : `Demo Mode ${config.simSpeed}x`}
          </Text>
        ) : null}
      </View>
    </View>
  );
};
