import { EnumDictionary } from "./index";
export enum SafetyStatus {
  DEFAULT,
  ALL_CLEAR,
  PREPARE_TO_SHELTER,
  SHELTER_IMMEDIATELY,
}

export type StatusConfig = {
  message: string;
  style: any;
  circleFill: string;
  glowRing: Uri;
  glowBar: Uri;
};

interface Uri {
  uri: any;
}

const ALL_CLEAR_COLOR = "#38b349";
const PREPARE_TO_SHELTER_COLOR = "#fbdc15";
const SHELTER_IMMEDIATELY_COLOR = "#d0021b";
const DEFAULT_COLOR = "#38b349";

export const Statuses: EnumDictionary<SafetyStatus, StatusConfig> = {
  [SafetyStatus.DEFAULT]: {
    message: "ALL CLEAR",
    style: { color: DEFAULT_COLOR },
    circleFill: `${DEFAULT_COLOR}00`,
    glowRing: { uri: require("../../assets/glow-ring/Clear.png") },
    glowBar: { uri: require("../../assets/glow-bar/Clear.png") },
  },
  [SafetyStatus.ALL_CLEAR]: {
    message: "ALL CLEAR",
    style: { color: ALL_CLEAR_COLOR },
    circleFill: `${ALL_CLEAR_COLOR}00`,
    glowRing: { uri: require("../../assets/glow-ring/Clear.png") },
    glowBar: { uri: require("../../assets/glow-bar/Clear.png") },
  },
  [SafetyStatus.PREPARE_TO_SHELTER]: {
    message: "PREPARE TO SHELTER",
    style: { color: PREPARE_TO_SHELTER_COLOR, fontWeight: "bold" },
    circleFill: `${PREPARE_TO_SHELTER_COLOR}50`,
    glowRing: { uri: require("../../assets/glow-ring/Prepare.png") },
    glowBar: { uri: require("../../assets/glow-bar/Prepare.png") },
  },
  [SafetyStatus.SHELTER_IMMEDIATELY]: {
    message: "SHELTER IMMEDIATELY",
    style: { color: SHELTER_IMMEDIATELY_COLOR, fontWeight: "bold" },
    circleFill: `${SHELTER_IMMEDIATELY_COLOR}50`,
    glowRing: {
      uri: require("../../assets/glow-ring/Shelter.png"),
    },
    glowBar: { uri: require("../../assets/glow-bar/Shelter.png") },
  },
};
