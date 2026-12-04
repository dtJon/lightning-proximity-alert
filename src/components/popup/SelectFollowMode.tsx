import React, { useContext, useEffect, useState } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from "react-native";
import { FollowType } from "../../api";
import { SiteLocationItem } from "./FacilityList";
import LocationContext from "../../context/location";
import { FollowTypeConfigs, FollowTypes } from "../../api/follow";

const SelectFollowMode = ({ item }: SiteLocationItem) => {
  useEffect(() => {}, []);
  const location = item;
  const { locationFollows, setLocationFollow } = useContext(LocationContext);
  const [modalVisible, setModalVisible] = useState(false);

  const openModal = () => {
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
  };

  const lf = locationFollows.find((d) => d.location.id === location.id);

  const followType = lf?.followType || FollowType.NEVER;
  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={openModal}>
        <Text style={{ color: "white", fontSize: 14 }}>
          {FollowTypeConfigs[followType].shortLabel}
        </Text>
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable onPress={closeModal} style={{ flex: 1 }}></Pressable>
          <View style={styles.modalContainer}>
            <TouchableOpacity
              key={"header-" + location.id}
              onPress={closeModal}
            >
              <Text style={styles.questionText}>
                Choose to be notified always, when you are nearby or turn off
                notifications for {location.name}.
              </Text>
            </TouchableOpacity>
            {FollowTypes.map((option) => (
              <TouchableOpacity
                key={option.value}
                onPress={() => {
                  const followType: FollowType = FollowType[option.value];

                  setLocationFollow({
                    location,
                    followType,
                  });
                  closeModal();
                }}
                style={[
                  styles.optionContainer,
                  followType === option.value ? styles.optionSelected : null,
                ]}
              >
                <Text style={styles.optionText}>{option.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    flex: 0.5,
    width: "100%",
    backgroundColor: "white",
    borderRadius: 15,
    padding: 20,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    marginHorizontal: 20,
    marginTop: -10,
    marginBottom: 10,

    // backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  optionText: {
    fontSize: 16,
    color: "black",
    textAlign: "center",
  },
  optionSelected: {
    backgroundColor: "#76bbff",
  },
  optionContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  questionText: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 20,
  },
  closeButton: {
    marginTop: 20,
  },
});

export default SelectFollowMode;
