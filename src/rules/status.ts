import { INearMidFar } from "../shared/interfaces";
import { SafetyStatus } from "../api/safety-status-config";

/** The all-clear countdown, and the window strikes count in: 30 minutes. */
export const COUNTDOWN_DURATION_SECONDS = 30 * 60;

/**
 * Status from the strikes held in the window (spec R12): any strike within
 * 10 miles means shelter, otherwise any within 20 miles means prepare.
 */
export const statusFor = ({
  near,
  mid,
}: Pick<INearMidFar, "near" | "mid">): SafetyStatus =>
  near.length > 0
    ? SafetyStatus.SHELTER_IMMEDIATELY
    : mid.length > 0
      ? SafetyStatus.PREPARE_TO_SHELTER
      : SafetyStatus.ALL_CLEAR;

/** Seconds until all clear after the latest strike within 10 miles (R15). */
export const countdownSecondsLeft = (now: number, latestNear: number): number =>
  Math.max(0, COUNTDOWN_DURATION_SECONDS - (now - latestNear));

/** Countdown text, MM:SS. */
export const formatCountdown = (seconds: number): string => {
  const s = Math.max(0, Math.floor(seconds));
  const mm = Math.floor(s / 60);
  return `${String(mm).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

/** A storm is within 20 miles: the status is Prepare or Shelter. */
export const isStormNear = (status: SafetyStatus): boolean =>
  status === SafetyStatus.PREPARE_TO_SHELTER ||
  status === SafetyStatus.SHELTER_IMMEDIATELY;
