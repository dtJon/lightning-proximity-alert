import Geolocation from "react-native-geolocation-service";
import PushNotification from "react-native-push-notification";
import { ICoords, ILocation, getDistanceInMeters } from "../../api/";

type GeofenceCallback = (
  enteredLocations: Array<ILocation>,
  leftLocations: Array<ILocation>
) => void;

class GeofencingService {
  isInsideFollowedLocations: boolean[] = [];

  startGeofencing = (
    followedLocations: ILocation[],
    radius: number,
    callback: GeofenceCallback
  ) => {
    Geolocation.watchPosition(
      (position) => {
        const { latitude: lat, longitude: lon } = position.coords;
        console.log(`Current Location: ${lat}, ${lon}`);

        const wereInsideFollowedLocations = [...this.isInsideFollowedLocations];
        this.isInsideFollowedLocations = followedLocations.map((location) =>
          this.checkFollowedLocation({ lat, lon }, location, radius)
        );

        this.handleFollowedLocationNotifications(
          wereInsideFollowedLocations,
          followedLocations,
          callback
        );
      },
      (error) => {
        console.warn(error);
      },
      {
        enableHighAccuracy: true,
        distanceFilter: 10,
      }
    );
  };

  checkFollowedLocation = (
    position: ICoords,
    followedLocation: ILocation,
    radius: number
  ): boolean => {
    const distance = this.calculateDistance(position, followedLocation.point);

    return distance <= radius;
  };

  calculateDistance = getDistanceInMeters;

  handleFollowedLocationNotifications = (
    wereInsideFollowedLocations: boolean[],
    followedLocations: ILocation[],
    callback: GeofenceCallback
  ) => {
    const enteredLocations: ILocation[] = [];
    const leftLocations: ILocation[] = [];

    this.isInsideFollowedLocations.forEach((isInside, index) => {
      if (isInside && !wereInsideFollowedLocations[index]) {
        enteredLocations.push(followedLocations[index]);
      } else if (!isInside && wereInsideFollowedLocations[index]) {
        leftLocations.push(followedLocations[index]);
      }
    });

    return { enteredLocations, leftLocations };
  };

  sendEnteringNotification = () => {
    PushNotification.localNotification({
      title: "Geofence Alert",
      message: "You are entering a geofenced area!",
    });
  };

  sendLeavingNotification = () => {
    PushNotification.localNotification({
      title: "Geofence Alert",
      message: "You are leaving a geofenced area!",
    });
  };
}

export default new GeofencingService();
