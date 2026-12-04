import { FollowType } from "../shared";
import { EnumDictionary } from "./index";

export type FollowTypeConfig = {
  label: string;
  shortLabel: string;
  value: FollowType;
};

export const FollowTypes = [
  { label: "Off", shortLabel: "OFF", value: FollowType.NEVER },
  { label: "Always", shortLabel: "ALWAYS", value: FollowType.ALWAYS },
  { label: "When Nearby", shortLabel: "NEARBY", value: FollowType.NEAR },
];

export const FollowTypeConfigs: EnumDictionary<FollowType, FollowTypeConfig> = {
  [FollowType.NEVER]: FollowTypes[0],
  [FollowType.ALWAYS]: FollowTypes[1],
  [FollowType.NEAR]: FollowTypes[2],
};
