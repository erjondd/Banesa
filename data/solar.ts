import { buildingConcept } from "./property";

export type IllustrativeSun = {
  position: [number, number, number];
  intensity: number;
  exposure: string;
};

const DAY_START = 6;
const DAY_END = 18;
const SUN_DISTANCE = 50;

export function getIllustrativeSun(hour: number): IllustrativeSun {
  const progress = Math.min(1, Math.max(0, (hour - DAY_START) / (DAY_END - DAY_START)));
  const azimuth = 90 + progress * 180;
  const altitude = 5 + Math.sin(progress * Math.PI) * 50;
  const relativeAzimuth = ((azimuth - buildingConcept.frontAzimuth) * Math.PI) / 180;
  const altitudeRadians = (altitude * Math.PI) / 180;
  const horizontal = Math.cos(altitudeRadians);
  const frontExposure = Math.cos(relativeAzimuth);
  const sideExposure = Math.abs(Math.sin(relativeAzimuth));

  let exposure: string;
  if (frontExposure > 0.65 && sideExposure > 0.55) {
    exposure = "Sun reaches the southeast-facing front and adjacent side";
  } else if (frontExposure > 0.65) {
    exposure = "Direct sun reaches the southeast-facing front";
  } else if (frontExposure > 0.15) {
    exposure = "Sun moves across the front toward the side";
  } else if (frontExposure < -0.15 && sideExposure > 0.55) {
    exposure = "Sun reaches the rear and adjacent side";
  } else if (frontExposure < -0.55) {
    exposure = "Sun reaches the rear façade";
  } else {
    exposure = "Direct sun reaches a side façade";
  }

  return {
    position: [
      Math.sin(relativeAzimuth) * horizontal * SUN_DISTANCE,
      Math.sin(altitudeRadians) * SUN_DISTANCE,
      Math.cos(relativeAzimuth) * horizontal * SUN_DISTANCE,
    ],
    intensity: 0.25 + Math.sin(progress * Math.PI) * 0.75,
    exposure,
  };
}
