import { clampParameter } from "../../core/types";
import {
  GAMMA_ACQUISITION_TIME_SPEC,
  GAMMA_NEUTRON_FLUX_SPEC,
  PENNING_MAGNETIC_FIELD_SPEC,
  PENNING_TARGET_NUCLIDES,
  type GammaDetectorType,
  type PenningNuclideId,
  type PenningStationMode,
} from "../../physics/penning-gamma-engine";

export {
  GAMMA_ACQUISITION_TIME_SPEC,
  GAMMA_NEUTRON_FLUX_SPEC,
  PENNING_MAGNETIC_FIELD_SPEC,
  PENNING_TARGET_NUCLIDES,
  type GammaDetectorType,
  type PenningNuclideId,
  type PenningStationMode,
};

export const clampParameterForPenning = clampParameter;
