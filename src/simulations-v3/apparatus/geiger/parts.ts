/**
 * Component registry, camera modes, connector signal-path metadata, and localStorage state
 * for the 3D Geiger–Müller counter apparatus (Hình 23.2 SGK Vật lí 12 KNTT, trang 105).
 */

import type { ApparatusComponent } from "../../core/types";
import { GEIGER_GATE_DURATION_SEC } from "../../physics/geiger-engine";

export type GeigerCameraMode = "overview" | "probe" | "display";

export interface GeigerCameraPreset {
  readonly mode: GeigerCameraMode;
  readonly nameVi: string;
  readonly description: string;
}

export const GEIGER_CAMERA_PRESETS: readonly GeigerCameraPreset[] = [
  {
    mode: "overview",
    nameVi: "Toàn cảnh",
    description:
      "Góc nhìn toàn bộ bàn thí nghiệm Hình 23.2: giá giữ mẫu, ống đếm, đầu nối, dây tín hiệu, bộ đếm & bộ định thời",
  },
  {
    mode: "probe",
    nameVi: "Cận đầu dò",
    description:
      "Góc cận giá giữ mẫu, lưới bảo vệ, cửa sổ mica, dây Anode vonfram trong ống đếm Geiger–Müller và đầu nối BNC ra",
  },
  {
    mode: "display",
    nameVi: "Đọc màn hình",
    description:
      "Góc nhìn trực diện màn hình đọc số xung, bộ định thời 5 giây, loa báo xung và đầu nối tín hiệu vào",
  },
] as const;

export const GEIGER_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "sample-holder",
    nameVi: "Giá giữ mẫu & Nguồn phóng xạ (1)",
    nameEn: "Sample Holder & Sealed Source",
    category: "source",
    pinCode: "(1)",
    pinLabel: "Giá giữ mẫu & Nguồn",
    pinAccent: "#facc15",
    anchor3D: [-6.25, 1.28, 0],
    explodedOffset: [-1.45, 0.25, 0],
    inspectCameraOffset: [1.6, 1.15, 3.2],
    materialVi:
      "Trụ thép không gỉ SUS304 khía rãnh, ổ kẹp đồng thau giữ đĩa nguồn phóng xạ kín hoạt độ thấp chuẩn phòng thí nghiệm.",
    role: "Giữ cố định viên nguồn phóng xạ kín trên giá đỡ đối diện cửa sổ ống đếm để khoảng cách và góc khối không đổi giữa các lần đo 5 giây.",
    whatIfRemovedVi:
      "Khoảng cách và góc khối từ nguồn tới cửa sổ ống GM thay đổi giữa các lần đo, không thể đối chiếu công bằng các cửa sổ 5,0 giây.",
  },
  {
    id: "gm-tube",
    nameVi: "Ống đếm Geiger–Müller (2)",
    nameEn: "Geiger–Müller Detector Tube",
    category: "detector",
    pinCode: "(2)",
    pinLabel: "Ống đếm Geiger–Müller",
    pinAccent: "#38bdf8",
    anchor3D: [-3.05, 1.38, 0],
    explodedOffset: [-0.25, 0.55, 0],
    inspectCameraOffset: [0.4, 1.1, 3.8],
    materialVi:
      "Nắp lưới bảo vệ đồng thau, cửa sổ mica mỏng ~2 mg/cm², vỏ trụ Cathode crôm–sắt (−) và dây trục Anode vonfram Ø 50 µm (+) trong khí Ar + halogen (~0,1 atm).",
    role: "Đầu thu chứa khí trơ áp suất thấp giữa vỏ trụ Cathode (−) và dây trục Anode (+, cao áp 400–900 V). Mỗi hạt phóng xạ đi qua cửa sổ mica gây ion hóa sơ cấp và nhân thác lũ điện tử Townsend tạo một xung điện ngắn.",
    whatIfRemovedVi:
      "Các hạt α, β, γ đi qua không khí mà không tạo thác lũ Townsend trên dây Anode nên bộ đếm không ghi nhận được bất kì xung nào.",
  },
  {
    id: "signal-connectors",
    nameVi: "Các đầu nối đồng trục BNC (Ra / Vào)",
    nameEn: "Coaxial BNC Signal Connectors",
    category: "structure",
    pinCode: "BNC",
    pinLabel: "Đầu nối cao áp BNC",
    pinAccent: "#fbbf24",
    anchor3D: [-1.08, 1.05, 0],
    explodedOffset: [0.55, 0.45, 0.35],
    inspectCameraOffset: [1.2, 0.95, 2.8],
    materialVi:
      "Khớp khóa lưỡi lê đồng mạ niken, lõi kim mạ vàng cách điện PTFE chịu cao áp phân cực 400–900 V.",
    role: "Gồm đầu nối BNC ở đuôi ống đếm (OUT) và ổ cắm BNC trên thân máy (SIGNAL IN), ghép kín đường truyền xung điện và cấp điện áp phân cực cao áp cho ống đếm.",
    whatIfRemovedVi:
      "Hở mạch cấp cao áp 400–900 V cho dây Anode vonfram và đứt đường thu xung sụt áp −ΔU qua tụ ghép C.",
  },
  {
    id: "signal-cable",
    nameVi: "Dây cáp tín hiệu đồng trục",
    nameEn: "Shielded Coaxial Signal Cable",
    category: "structure",
    pinCode: "RG58",
    pinLabel: "Cáp đồng trục BNC",
    pinAccent: "#22d3ee",
    anchor3D: [0.35, -0.45, 1.65],
    explodedOffset: [0.25, -0.55, 0.95],
    inspectCameraOffset: [1.4, 1.1, 3.1],
    materialVi:
      "Cáp đồng trục RG-58 trở kháng 50 Ω có lớp lưới đồng bện chống nhiễu nối chung đất với vỏ Cathode ống GM.",
    role: "Dẫn nguyên vẹn từng xung điện từ đầu nối đuôi ống đếm Geiger–Müller sang ngõ vào của bộ chuyển đổi – hiển thị số đếm, chống nhiễu điện từ bên ngoài.",
    whatIfRemovedVi:
      "Nhiễu điện từ bên ngoài thâm nhập trực tiếp vào ngõ khuếch đại làm máy nhảy số đếm giả liên tục.",
  },
  {
    id: "counter-display",
    nameVi: "Bộ đếm xung có màn hình & loa (3, 4, 5)",
    nameEn: "Digital Pulse Counter & Audio Unit",
    category: "measurement",
    pinCode: "(3-5)",
    pinLabel: "Máy đếm xung Scaler",
    pinAccent: "#fb7185",
    anchor3D: [3.35, -0.85, 1.45],
    explodedOffset: [1.35, -0.2, 0.25],
    inspectCameraOffset: [0.2, 0.9, 4.6],
    materialVi:
      "Nguồn cao áp DC 400–900 V, điện trở tải Anode R (1–10 MΩ), tụ ghép xung C, mạch chuẩn hóa ngưỡng, loa báo xung (4) và LED số (5).",
    role: "Khuếch đại xung sụt áp qua tụ ghép C từ ống đếm, phát tiếng “tách” qua loa (4) và tăng số đọc trên màn hình điện tử (5) thêm 1 đơn vị mỗi khi ghi nhận 1 xung sau thời gian chết τ_dead.",
    whatIfRemovedVi:
      "Xung sụt áp nhỏ trên điện trở tải R không được tách khỏi cao áp DC và chuẩn hóa thành số đếm hiển thị.",
  },
  {
    id: "timer-unit",
    nameVi: "Bộ định thời cửa sổ đo (5,0 giây)",
    nameEn: "Gate Timer Module (5.0 s)",
    category: "control",
    pinCode: "Δt",
    pinLabel: "Bộ định thời 5,0 s",
    pinAccent: "#4ade80",
    anchor3D: [3.45, 2.52, 0],
    explodedOffset: [1.35, 0.95, -0.25],
    inspectCameraOffset: [0.2, 0.85, 4.2],
    materialVi:
      "Bộ tạo xung nhịp thạch anh điều khiển cổng đếm điện tử đóng/mở chính xác theo cửa sổ 5,00 giây.",
    role: "Mở và đóng cổng đếm chính xác trong từng khoảng thời gian định trước (5,0 giây theo Bảng 23.1 SGK) để học sinh đối chiếu số xung giữa các lượt đo bằng nhau.",
    whatIfRemovedVi:
      "Bấm giờ bằng tay gây sai lệch độ rộng cửa sổ đo Δt, làm lu mờ quy luật thăng giáng thống kê Poisson của hiện tượng phóng xạ.",
  },
] as const;

export interface GeigerQuickPartMeta {
  readonly partId: string;
  readonly shortBadge: string;
  readonly stepOrder: number;
  readonly signalCue: string;
}

/** Thứ tự lần theo đường đi tín hiệu từ mẫu → đầu dò → đầu nối → dây cáp → bộ đếm & bộ định thời */
export const GEIGER_SIGNAL_PATH_PARTS: readonly GeigerQuickPartMeta[] = [
  {
    partId: "sample-holder",
    shortBadge: "1 · Giá giữ mẫu",
    stepOrder: 1,
    signalCue: "Phát tia phóng xạ ngẫu nhiên",
  },
  {
    partId: "gm-tube",
    shortBadge: "2 · Ống đếm GM",
    stepOrder: 2,
    signalCue: "Thác lũ Townsend → xung điện",
  },
  {
    partId: "signal-connectors",
    shortBadge: "3 · Đầu nối BNC",
    stepOrder: 3,
    signalCue: "Cấp 400–900 V & lấy xung OUT",
  },
  {
    partId: "signal-cable",
    shortBadge: "4 · Dây tín hiệu",
    stepOrder: 4,
    signalCue: "Truyền xung đồng trục chống nhiễu",
  },
  {
    partId: "counter-display",
    shortBadge: "5 · Bộ đếm & màn hình",
    stepOrder: 5,
    signalCue: "Tách xung qua R–C → đếm +1",
  },
  {
    partId: "timer-unit",
    shortBadge: "6 · Bộ định thời",
    stepOrder: 6,
    signalCue: "Khóa đúng cửa sổ 5,0 giây",
  },
] as const;

export function getGeigerComponent(id: string): ApparatusComponent | undefined {
  return GEIGER_COMPONENTS.find((c) => c.id === id);
}

const RAYCAST_PRIORITY: readonly string[] = [
  "signal-connectors",
  "sample-holder",
  "gm-tube",
  "signal-cable",
  "timer-unit",
  "counter-display",
];

export function resolveGeigerRaycastPart(hitIds: readonly string[]): string | null {
  if (hitIds.length === 0) return null;
  for (const preferred of RAYCAST_PRIORITY) {
    if (hitIds.includes(preferred)) {
      return preferred;
    }
  }
  return hitIds[0] ?? null;
}

export interface GeigerSavedRun {
  readonly id: number;
  readonly runNumber: number;
  /** Thời lượng của lượt đo (giây) — lưu độc lập cho từng lượt */
  readonly durationSec: number;
  /** Số xung ghi nhận trong cửa sổ đo — bảo toàn chính xác kể cả khi bằng 0 */
  readonly pulses: number;
  readonly trialSeed: number;
}

export type GeigerMeasurementStatus = "idle" | "measuring" | "completed";

export const GEIGER_V3_STORAGE_KEY = "b23-geiger-v3-state-v1";
export const GEIGER_STORAGE_EVENT = "b23-geiger-v3-changed";

export interface GeigerV3PersistedState {
  readonly cameraMode: GeigerCameraMode;
  readonly selectedPartId: string | null;
  readonly trialSeed: number;
  readonly status: GeigerMeasurementStatus;
  readonly durationSec: number;
  /** Số xung hiện trên màn hình sau khi hoàn tất lượt đang xem */
  readonly completedPulses: number | null;
  /** Đánh dấu lượt vừa đo xong đã được lưu vào bảng hay chưa */
  readonly currentWindowSaved: boolean;
  readonly savedRuns: readonly GeigerSavedRun[];
}

export const INITIAL_GEIGER_V3_STATE: GeigerV3PersistedState = {
  cameraMode: "overview",
  selectedPartId: null,
  trialSeed: 103,
  status: "idle",
  durationSec: GEIGER_GATE_DURATION_SEC,
  completedPulses: null,
  currentWindowSaved: false,
  savedRuns: [],
};

function parseSavedRun(raw: unknown, fallbackIndex: number): GeigerSavedRun | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (
    typeof r.durationSec !== "number" ||
    !Number.isFinite(r.durationSec) ||
    r.durationSec <= 0 ||
    typeof r.pulses !== "number" ||
    !Number.isFinite(r.pulses) ||
    r.pulses < 0
  ) {
    return null;
  }
  return {
    id: typeof r.id === "number" && Number.isFinite(r.id) ? Math.floor(r.id) : fallbackIndex + 1,
    runNumber:
      typeof r.runNumber === "number" && Number.isFinite(r.runNumber) && r.runNumber >= 1
        ? Math.floor(r.runNumber)
        : fallbackIndex + 1,
    durationSec: Number(r.durationSec),
    pulses: Math.max(0, Math.round(r.pulses)),
    trialSeed:
      typeof r.trialSeed === "number" && Number.isFinite(r.trialSeed)
        ? Math.floor(r.trialSeed)
        : 101 + fallbackIndex,
  };
}

export function parseGeigerV3State(raw: string): GeigerV3PersistedState {
  if (!raw) return INITIAL_GEIGER_V3_STATE;
  try {
    const p = JSON.parse(raw) as Partial<GeigerV3PersistedState>;
    const cameraMode: GeigerCameraMode =
      p.cameraMode === "overview" || p.cameraMode === "probe" || p.cameraMode === "display"
        ? p.cameraMode
        : INITIAL_GEIGER_V3_STATE.cameraMode;
    const selectedPartId =
      typeof p.selectedPartId === "string" && GEIGER_COMPONENTS.some((c) => c.id === p.selectedPartId)
        ? p.selectedPartId
        : null;
    const trialSeed =
      typeof p.trialSeed === "number" && Number.isFinite(p.trialSeed) && p.trialSeed >= 1
        ? Math.floor(p.trialSeed)
        : INITIAL_GEIGER_V3_STATE.trialSeed;
    const completedPulses =
      typeof p.completedPulses === "number" && Number.isFinite(p.completedPulses) && p.completedPulses >= 0
        ? Math.round(p.completedPulses)
        : null;
    const status: GeigerMeasurementStatus =
      p.status === "completed" && completedPulses !== null ? "completed" : "idle";
    const durationSec =
      typeof p.durationSec === "number" && Number.isFinite(p.durationSec) && p.durationSec > 0
        ? Number(p.durationSec)
        : GEIGER_GATE_DURATION_SEC;
    const savedRuns: GeigerSavedRun[] = Array.isArray(p.savedRuns)
      ? p.savedRuns
          .map((item, idx) => parseSavedRun(item, idx))
          .filter((item): item is GeigerSavedRun => item !== null)
      : [];
    const currentWindowSaved = Boolean(p.currentWindowSaved) && status === "completed";

    return {
      cameraMode,
      selectedPartId,
      trialSeed,
      status,
      durationSec,
      completedPulses,
      currentWindowSaved,
      savedRuns,
    };
  } catch {
    return INITIAL_GEIGER_V3_STATE;
  }
}

export function subscribeGeigerStorage(listener: () => void): () => void {
  window.addEventListener("storage", listener);
  window.addEventListener(GEIGER_STORAGE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(GEIGER_STORAGE_EVENT, listener);
  };
}

export function getGeigerRawSnapshot(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(GEIGER_V3_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function writeGeigerV3State(
  updater:
    | GeigerV3PersistedState
    | ((prev: GeigerV3PersistedState) => GeigerV3PersistedState),
): void {
  if (typeof window === "undefined") return;
  const current = parseGeigerV3State(getGeigerRawSnapshot());
  const next = typeof updater === "function" ? updater(current) : updater;
  try {
    window.localStorage.setItem(GEIGER_V3_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(GEIGER_STORAGE_EVENT));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
