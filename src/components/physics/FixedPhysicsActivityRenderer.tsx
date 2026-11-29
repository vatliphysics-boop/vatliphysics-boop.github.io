"use client";

import { useCallback, useState } from "react";
import {
  CANONICAL_PHASE2_ACTIVITY_KEYS,
  getCanonicalPhysicsActivities,
  getCanonicalPhysicsActivity,
  normalizeActivityKey,
  type CanonicalActivityKey,
  type NuclearPhysicsLessonCode,
} from "@/lib/curriculum";
import { B22ConservationWorkbench } from "@/components/learning/chapter4/B22ConservationWorkbench";
import { AtomicModelsComparisonSim } from "@/components/learning/AtomicModelsComparisonSim";
import { RutherfordApparatusV3 } from "@/simulations-v3/apparatus/rutherford/RutherfordApparatusV3";
import { MassSpectrometerApparatusV3 } from "@/simulations-v3/apparatus/mass-spectrometer/MassSpectrometerApparatusV3";
import { BlackettApparatusV3 } from "@/simulations-v3/apparatus/blackett/BlackettApparatusV3";
import { PenningGammaApparatusV3 } from "@/simulations-v3/apparatus/penning-gamma-spectrometer/PenningGammaApparatusV3";
import { FissionChamberApparatusV3 } from "@/simulations-v3/apparatus/fission-chamber/FissionChamberApparatusV3";
import { TokamakApparatusV3 } from "@/simulations-v3/apparatus/tokamak/TokamakApparatusV3";
import { GeigerApparatusV3 } from "@/simulations-v3/apparatus/geiger/GeigerApparatusV3";
import { RadiationFieldApparatusV3 } from "@/simulations-v3/apparatus/radiation-field/RadiationFieldApparatusV3";
import { HalfLifeApparatusV3 } from "@/simulations-v3/apparatus/half-life/HalfLifeApparatusV3";
import { ShieldingBenchApparatusV3 } from "@/simulations-v3/apparatus/shielding-bench/ShieldingBenchApparatusV3";
import { AmsCarbon14ApparatusV3 } from "@/simulations-v3/apparatus/ams-carbon14/AmsCarbon14ApparatusV3";
import { PwrPlantApparatusV3 } from "@/simulations-v3/apparatus/pwr-plant/PwrPlantApparatusV3";
import { PetSpectApparatusV3 } from "@/simulations-v3/apparatus/pet-spect-scanner/PetSpectApparatusV3";
import { CobaltIrradiatorApparatusV3 } from "@/simulations-v3/apparatus/cobalt-irradiator/CobaltIrradiatorApparatusV3";
import { ElectroscopeApparatusV3 } from "@/simulations-v3/apparatus/electroscope-ionization/ElectroscopeApparatusV3";
import { Ba137mScalerApparatusV3 } from "@/simulations-v3/apparatus/ba137m-scaler-logger/Ba137mScalerApparatusV3";
import { McaSpectrumApparatusV3 } from "@/simulations-v3/apparatus/mca-spectrum-station/McaSpectrumApparatusV3";
import { getStationByActivityKey } from "@/simulations-v3/core/ApparatusRegistry";

export type ActivityKey = CanonicalActivityKey;

export type PhysicsActivityProps = {
  activityKey: ActivityKey;
  customPrompt?: string;
  onProgress?: (done: boolean) => void;
  lockedPhase1Prediction?: {
    readonly choiceLabel: string;
    readonly reason: string;
    readonly bringQuestion?: string;
  } | null;
  onOpenPhase1?: () => void;
};

export const ACTIVITY_KEYS = {
  B21: getCanonicalPhysicsActivities("B21").map((activity) => activity.key),
  B22: getCanonicalPhysicsActivities("B22").map((activity) => activity.key),
  B23: getCanonicalPhysicsActivities("B23").map((activity) => activity.key),
  B24: getCanonicalPhysicsActivities("B24").map((activity) => activity.key),
  B25: getCanonicalPhysicsActivities("B25").map((activity) => activity.key),
} satisfies Record<NuclearPhysicsLessonCode, readonly ActivityKey[]>;

function UnavailableActivity({ activityKey }: PhysicsActivityProps) {
  const activity = getCanonicalPhysicsActivity(activityKey);
  return (
    <div className="physics-lab" role="status">
      <p className="physics-intro">{activity?.title ?? "Hoạt động vật lí"}</p>
      <p className="physics-note">
        Hoạt động này chưa tìm thấy mã thiết bị tương ứng trong hệ thống V3.
      </p>
    </div>
  );
}

export function FixedPhysicsActivityRenderer({
  activityKey,
  onProgress,
  lockedPhase1Prediction,
  onOpenPhase1,
}: PhysicsActivityProps) {
  const normalized = normalizeActivityKey(activityKey);
  if (!normalized) return <UnavailableActivity activityKey={activityKey} />;

  switch (normalized) {
    // B21
    case "rutherford_alpha_scattering":
      return (
        <RutherfordApparatusV3
          onProgress={onProgress}
          lockedPhase1Prediction={lockedPhase1Prediction}
          onOpenPhase1={onOpenPhase1}
        />
      );
    case "nuclear_structure_builder":
      return <MassSpectrometerApparatusV3 mode="size_table" onProgress={onProgress} />;
    case "isotope_and_nuclear_size":
      return <MassSpectrometerApparatusV3 mode="isotopes" onProgress={onProgress} />;

    // B22
    case "nuclear_reaction_balancer":
      return <B22ConservationWorkbench onProgress={onProgress} />;
    case "binding_energy_lab":
      return <PenningGammaApparatusV3 onProgress={onProgress} />;
    case "nuclear_fission":
      return <FissionChamberApparatusV3 onProgress={onProgress} />;
    case "nuclear_fusion":
      return <TokamakApparatusV3 onProgress={onProgress} />;

    // B23
    case "geiger_random_decay":
      return <GeigerApparatusV3 onProgress={onProgress} />;
    case "radiation_properties":
      return <RadiationFieldApparatusV3 onProgress={onProgress} />;
    case "radioactive_decay_half_life":
      return <HalfLifeApparatusV3 onProgress={onProgress} />;
    case "radiation_safety":
      return <ShieldingBenchApparatusV3 onProgress={onProgress} />;
    case "carbon14_dating":
      return <AmsCarbon14ApparatusV3 onProgress={onProgress} />;

    // B24
    case "nuclear_power_energy_flow":
      return <PwrPlantApparatusV3 initialFocus="energy_chain" onProgress={onProgress} />;
    case "reactor_control_concept":
      return <PwrPlantApparatusV3 initialFocus="reactor_control" onProgress={onProgress} />;
    case "nuclear_medicine":
      return <PetSpectApparatusV3 onProgress={onProgress} />;
    case "radiation_applications":
      return <CobaltIrradiatorApparatusV3 onProgress={onProgress} />;

    // B25
    case "nuclear_physics_practice_lab":
      return <Ba137mScalerApparatusV3 onProgress={onProgress} />;

    default:
      return <UnavailableActivity activityKey={activityKey} />;
  }
}

export function StationApparatusRenderer({
  stationId,
  onProgress,
}: {
  readonly stationId: string;
  readonly onProgress?: (done: boolean) => void;
}) {
  switch (stationId) {
    case "rutherford":
      return <RutherfordApparatusV3 onProgress={onProgress} />;
    case "atomic-models":
      return <AtomicModelsComparisonSim onProgress={onProgress} />;
    case "mass-spectrometer":
      return <MassSpectrometerApparatusV3 mode="isotopes" onProgress={onProgress} />;
    case "blackett":
      return <BlackettApparatusV3 />;
    case "penning-gamma-spectrometer":
      return <PenningGammaApparatusV3 onProgress={onProgress} />;
    case "fission-chamber":
      return <FissionChamberApparatusV3 onProgress={onProgress} />;
    case "tokamak":
      return <TokamakApparatusV3 onProgress={onProgress} />;
    case "geiger":
      return <GeigerApparatusV3 onProgress={onProgress} />;
    case "radiation-field":
      return <RadiationFieldApparatusV3 onProgress={onProgress} />;
    case "half-life":
      return <HalfLifeApparatusV3 onProgress={onProgress} />;
    case "shielding-bench":
      return <ShieldingBenchApparatusV3 onProgress={onProgress} />;
    case "ams-carbon14":
      return <AmsCarbon14ApparatusV3 onProgress={onProgress} />;
    case "pwr-plant":
      return <PwrPlantApparatusV3 initialFocus="reactor_control" onProgress={onProgress} />;
    case "pet-spect-scanner":
      return <PetSpectApparatusV3 onProgress={onProgress} />;
    case "cobalt-irradiator":
      return <CobaltIrradiatorApparatusV3 onProgress={onProgress} />;
    case "electroscope-ionization":
      return <ElectroscopeApparatusV3 onProgress={onProgress} />;
    case "ba137m-scaler-logger":
      return <Ba137mScalerApparatusV3 onProgress={onProgress} />;
    case "mca-spectrum-station":
      return <McaSpectrumApparatusV3 onProgress={onProgress} />;
    default:
      return null;
  }
}

export function PhysicsActivityList({
  lessonCode,
  onCompleteAll,
  requiredActivity,
  omitActivity,
}: {
  lessonCode: NuclearPhysicsLessonCode;
  onCompleteAll?: () => void;
  requiredActivity?: CanonicalActivityKey;
  omitActivity?: CanonicalActivityKey;
}) {
  const activities = (getCanonicalPhysicsActivities(lessonCode) || []).filter(
    (activity) => activity.key !== omitActivity,
  );
  const required = requiredActivity
    ? activities.filter((activity) => activity.key === requiredActivity)
    : activities;
  const [expanded, setExpanded] = useState<string | null>(
    requiredActivity ?? activities[0]?.key ?? null,
  );
  const [completionMap, setCompletionMap] = useState<Record<string, boolean>>({});

  const handleActivityProgress = useCallback((key: string, done: boolean) => {
    setCompletionMap((prev) => {
      if (prev[key] === done) return prev;
      return { ...prev, [key]: done };
    });
  }, []);

  const allActivitiesDone = required.every((a) => completionMap[a.key]);

  return (
    <div className="physics-activity-list">
      {activities.map((activity, index) => (
        <article
          className="student-paper"
          key={activity.activityCode}
          style={{ marginBottom: "32px" }}
        >
          <header
            style={{
              marginBottom: "20px",
              borderBottom: "1px solid var(--border-light)",
              paddingBottom: "16px",
            }}
          >
            <p className="student-kicker">
              {activity.activityCode}
              {getStationByActivityKey(activity.key)
                ? ` · Thiết bị V3: ${getStationByActivityKey(activity.key)?.stationId}`
                : ""}
              {requiredActivity &&
                (activity.key === requiredActivity ? " · Hoạt động chính" : " · Tự chọn")}
            </p>
            <h3 className="student-heading">
              <button
                type="button"
                className="activity-expand"
                aria-expanded={expanded === activity.key}
                aria-controls={`activity-${activity.key}`}
                onClick={() => setExpanded(expanded === activity.key ? null : activity.key)}
              >
                {activity.title}{" "}
                <span aria-hidden="true">{expanded === activity.key ? "−" : "+"}</span>
              </button>
            </h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "15px", lineHeight: 1.55 }}>
              {activity.shortDescription}
            </p>
            {completionMap[activity.key] && (
              <p
                style={{
                  color: "var(--semantic-success)",
                  fontSize: "13.5px",
                  marginTop: "6px",
                  fontWeight: 600,
                }}
              >
                ✓ Đã hoàn thành tiêu chí hoạt động {index + 1}
              </p>
            )}
          </header>
          {expanded === activity.key && (
            <div id={`activity-${activity.key}`}>
              <FixedPhysicsActivityRenderer
                activityKey={activity.key}
                onProgress={(done) => handleActivityProgress(activity.key, done)}
              />
            </div>
          )}
        </article>
      ))}
      {onCompleteAll && (
        <div style={{ textAlign: "center", marginTop: "24px" }}>
          <button
            className="btn primary"
            onClick={onCompleteAll}
            disabled={!allActivitiesDone}
          >
            {allActivitiesDone
              ? "Đánh dấu đã hoàn thành các mô phỏng"
              : `Hoàn thành ${required.filter((a) => completionMap[a.key]).length}/${required.length} hoạt động chính`}
          </button>
        </div>
      )}
    </div>
  );
}

export { CANONICAL_PHASE2_ACTIVITY_KEYS };
