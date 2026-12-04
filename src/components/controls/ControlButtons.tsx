import { CONTROL_PANEL_HEIGHT } from "../layout";
import React, { useContext } from "react";
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  Dimensions,
  Image,
} from "react-native";

import LocationContext from "../../context/location";
import { MID_LABEL_TEXT, NEAR_LABEL_TEXT, Statuses } from "../../api/index";

const ControlButtons = () => {
  const {
    safetyStatus,
    countdownText,
    nearStrikes: nearFlashes,
    midStrikes: midFlashes,
  } = useContext(LocationContext);

  const statusConfig = Statuses[safetyStatus];
  return (
    <View style={[{ flex: 1 }, styles.container]}>
      <View style={[{ flex: 0.3 }]}>
        <Text style={[styles.header]}>30-MINUTE STRIKE COUNTER</Text>
      </View>
      <View style={[{ flex: 2 }, styles.timerContainer]}>
        <View style={styles.row}>
          <TouchableOpacity style={styles.box}>
            <Text style={styles.boxText}>{NEAR_LABEL_TEXT}</Text>
            <Text style={styles.flashCount}>{nearFlashes.length}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.box}>
            <Text style={styles.boxText}>{MID_LABEL_TEXT}</Text>
            <Text style={styles.flashCount}>
              {midFlashes.length + nearFlashes.length}
            </Text>
          </TouchableOpacity>
        </View>
        <View style={[{ flex: 2 }, styles.safetyStatusBackground]}>
          <Image
            source={statusConfig.glowBar.uri}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.countdownContainer}>
            <Text style={[styles.timerText]}>{countdownText}</Text>
          </View>
        </View>
      </View>
      <View style={[{ flex: 0.5 }, styles.messageTextContainer]}>
        <Text style={[styles.messageText, statusConfig.style]}>
          {statusConfig.message}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  debugBox: { borderWidth: 1, borderColor: "gray" },
  header: { color: "#fff", fontWeight: "600" },
  safetyStatusBackground: {
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    minHeight: 75,
  },
  countdownContainer: { alignSelf: "flex-end" },
  flashCount: {
    color: "white",
    marginTop: 10,
    fontSize: 20,
    padding: 10,
  },
  boxText: {
    position: "absolute",
    justifyContent: "center",
    fontSize: 12,
    top: 1,
    color: "white",
    fontWeight: "bold",
  },
  box: {
    width: "20%",
    margin: 10,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "gray",
  },
  container: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    height: CONTROL_PANEL_HEIGHT,
    backgroundColor: "#1e1e1b",
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "column",
    paddingTop: 10,
    paddingBottom: 60,
  },
  timerContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  messageTextContainer: { marginTop: 40 },
  messageText: { fontSize: 20, textTransform: "uppercase" },
  row: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  text: {
    fontSize: 20,
    fontWeight: "bold",
  },
  timerText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
  },
  circle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 0,
    justifyContent: "center",
    alignItems: "center",
    borderColor: "#fff",
  },
});

export default ControlButtons;
