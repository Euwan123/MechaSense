import { RecordingPresets } from 'expo-audio';

/** Metering for optional level UI; same sample rate as playback analysis assumption */
export const MECHASENSE_RECORD_OPTIONS = {
  ...RecordingPresets.HIGH_QUALITY,
  isMeteringEnabled: true,
};
