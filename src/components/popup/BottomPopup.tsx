import React, { useContext, useState } from "react";
import LocationContext from "../../context/location";
import { ISiteLocation } from "../../api/";
import { StyleSheet } from "react-native";

import {
  SafeAreaView,
  Text,
  Modal,
  Dimensions,
  Pressable,
  FlatList,
  TouchableOpacity,
  View,
} from "react-native";
import SelectFollowMode from "./SelectFollowMode";

export interface SiteLocationItem {
  item: ISiteLocation;
}

const BottomPopup = ({
  show,
  title,
  animationType,
  closePopup,
  haveOutsideTouch,
}: any) => {
  const { allLocations, setCurrentLocation } = useContext(LocationContext);

  const renderItem = ({ item }: SiteLocationItem) => {
    const location = item;
    return (
      <View style={styles.container}>
        <TouchableOpacity
          onPress={() => {
            setCurrentLocation(location);
            closePopup();
          }}
          style={styles.locationItem}
        >
          <Text style={styles.itemText}>{location.name}</Text>
        </TouchableOpacity>
        <View
          style={{
            flex: 0.5,
            borderBottomColor: "grey",
            borderBottomWidth: 0.5,
          }}
        >
          <SelectFollowMode item={location} />
        </View>
      </View>
    );
  };

  const renderContent = () => {
    return (
      <SafeAreaView>
        <FlatList
          data={allLocations}
          showsVerticalScrollIndicator={false}
          renderItem={renderItem}
          keyExtractor={(item) => `key-${item.id}`}
          contentContainerStyle={{
            paddingBottom: 40,
          }}
        />
      </SafeAreaView>
    );
  };

  return (
    <Modal
      animationType={animationType}
      transparent={true}
      visible={show}
      onRequestClose={() => {}}
    >
      <View style={{ flex: 1 }}>
        <Pressable
          onPress={() => {
            closePopup();
          }}
          style={{ flex: 1 }}
        ></Pressable>

        <View style={styles.content}>
          <Text style={styles.contentText}>{title.toUpperCase()}</Text>
          {renderContent()}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  column: {
    flex: 1,
    marginRight: 8,
    backgroundColor: "lightgray",
    padding: 16,
  },
  itemText: {
    fontSize: 18,
    marginLeft: 18,
    fontWeight: "normal",
    color: "#fff",
  },
  locationItem: {
    height: 50,
    flex: 1,
    justifyContent: "space-between",
    alignItems: "center",
    flexDirection: "row",
    borderBottomColor: "grey",
    borderBottomWidth: 0.5,
  },
  content: {
    paddingBottom: 20,
    bottom: 0,
    position: "absolute",
    width: "100%",
    backgroundColor: "#1e1d1b",
    height: Dimensions.get("window").height * 0.4,
  },
  contentText: {
    alignSelf: "center",
    color: "#fff",
    fontSize: 20,
    fontWeight: "500",
    margin: 15,
  },
});

export default BottomPopup;
