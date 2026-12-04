import React, { useContext } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import LocationContext from "../../context/location";
import { ISiteLocation } from "../../api/";
import SelectFollowMode from "./SelectFollowMode";

export interface SiteLocationItem {
  item: ISiteLocation;
}

/** Facilities near you, always shown under the status panel. Tap one to watch it. */
const FacilityList = () => {
  const { allLocations, currentLocation, setCurrentLocation } =
    useContext(LocationContext);

  const renderItem = ({ item }: SiteLocationItem) => {
    const selected = currentLocation?.id === item.id;
    return (
      <View style={styles.row}>
        <TouchableOpacity
          onPress={() => setCurrentLocation(item)}
          style={styles.locationItem}
        >
          <Text style={[styles.itemText, selected && styles.selectedText]}>
            {item.name}
          </Text>
        </TouchableOpacity>
        <View style={styles.follow}>
          <SelectFollowMode item={item} />
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>SELECT FACILITY</Text>
      <FlatList
        data={allLocations as ISiteLocation[]}
        showsVerticalScrollIndicator={false}
        renderItem={renderItem}
        keyExtractor={(item) => `key-${item.id}`}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No facilities nearby</Text>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1e1d1b",
    borderTopColor: "grey",
    borderTopWidth: 0.5,
  },
  title: {
    alignSelf: "center",
    color: "#fff",
    fontSize: 16,
    fontWeight: "500",
    marginVertical: 8,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomColor: "grey",
    borderBottomWidth: 0.5,
  },
  locationItem: {
    height: 44,
    flex: 1,
    justifyContent: "center",
  },
  itemText: {
    fontSize: 17,
    marginLeft: 18,
    color: "#fff",
  },
  selectedText: {
    fontWeight: "bold",
    color: "#76bbff",
  },
  follow: { flex: 0.5 },
  emptyText: {
    color: "#aaa",
    textAlign: "center",
    marginTop: 12,
  },
});

export default FacilityList;
