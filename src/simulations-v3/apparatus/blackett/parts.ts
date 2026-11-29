import type { ApparatusComponent } from "../../core/types";
import type { BlackettRunMode } from "../../physics/blackett-engine";

export type BlackettPartId =
  | "chamber-body"
  | "adiabatic-piston"
  | "rubber-gasket"
  | "observation-window"
  | "alpha-entry-port"
  | "observation-zone"
  | "stereo-cameras"
  | "vapor-tracks";

export type BlackettCameraMode = "overview" | "window" | "port";

export interface BlackettCameraPresetSpec {
  readonly mode: BlackettCameraMode;
  readonly label: string;
  readonly badge: string;
  readonly description: string;
}

export const BLACKETT_CAMERA_PRESETS: readonly BlackettCameraPresetSpec[] = [
  {
    mode: "overview",
    label: "Toàn cảnh 3D",
    badge: "Góc toàn cảnh thiết bị",
    description:
      "Quan sát tổng thể cấu tạo buồng sương giãn nở Wilson–Blackett: xilanh khí N₂, cửa sổ kính đỉnh, gioăng cao su, pít-tông nhung đen, đèn khe thủy ngân và cặp máy ảnh lập thể.",
  },
  {
    mode: "window",
    label: "Góc cửa sổ quan sát",
    badge: "Nhìn thẳng qua cửa sổ kính (đối chiếu Hình 22.2)",
    description:
      "Đặt mắt/máy ảnh nhìn thẳng qua cửa sổ kính phía trên xuống nền nhung đen để đối chiếu trực tiếp vết đi thẳng (Lượt 1) và vết chữ Y (1)–(2)–(3)–(4) của Blackett (Hình 22.2 SGK tr. 96).",
  },
  {
    mode: "port",
    label: "Cận vị trí hạt tới",
    badge: "Cận cổng nguồn α & vùng va chạm",
    description:
      "Quan sát gần khe chuẩn trực đưa hạt α vào vùng khí Nitrogen siêu bão hòa và điểm kết thúc của vệt hạt α tại đỉnh va chạm (2).",
  },
] as const;

export interface BlackettPartGuide {
  readonly partId: BlackettPartId;
  readonly stepNumber: number;
  readonly shortName: string;
  readonly buttonLabel: string;
  readonly detailFunction: string;
}

export const BLACKETT_PART_GUIDES: readonly BlackettPartGuide[] = [
  {
    partId: "chamber-body",
    stepNumber: 1,
    shortName: "Xilanh buồng giãn nở khí N₂",
    buttonLabel: "1 · Xilanh N₂",
    detailFunction:
      "Thân buồng hình trụ kín bằng đồng thau – thép sơn đen mờ chứa khí Nitrogen (¹⁴₇N) bão hòa hơi rượu–nước và van xả nhanh kích hoạt giãn đoạn nhiệt.",
  },
  {
    partId: "adiabatic-piston",
    stepNumber: 2,
    shortName: "Pít-tông giãn đoạn nhiệt đáy nhung đen",
    buttonLabel: "2 · Pít-tông nhung",
    detailFunction:
      "Pít-tông sập nhanh làm thể tích tăng tỉ số V₂/V₁ ≈ 1,31, hạ nhiệt độ khí N₂ xuống ~263 K tạo hơi quá bão hòa; mặt đỉnh phủ nhung đen tuyệt đối giúp vết sương trắng nổi bật.",
  },
  {
    partId: "rubber-gasket",
    stepNumber: 3,
    shortName: "Vòng gioăng cao su ép kín chân không",
    buttonLabel: "3 · Gioăng cao su",
    detailFunction:
      "Vòng đệm cao su đàn hồi ép chặt giữa thành xilanh N₂ và nắp kính quang học, ngăn rò khí khi pít-tông giật sập áp suất đột ngột.",
  },
  {
    partId: "observation-window",
    stepNumber: 4,
    shortName: "Nắp kính quang học quan sát phía trên",
    buttonLabel: "4 · Nắp kính đỉnh",
    detailFunction:
      "Đĩa kính borosilicate phẳng trong suốt siết vành đồng giữ kín ở đỉnh buồng để quan sát và chụp ảnh vết hạt α (Hình 22.2 SGK tr. 96).",
  },
  {
    partId: "alpha-entry-port",
    stepNumber: 5,
    shortName: "Vị trí hạt tới (Nguồn α & khe chuẩn trực)",
    buttonLabel: "5 · Cổng nguồn α",
    detailFunction:
      "Ống giữ nguồn phóng xạ phát hạt α (⁴₂He²⁺) gắn khe chuẩn trực ở thành trái buồng, định hướng chùm hạt α bay ngang vào khí Nitrogen đúng nhịp giãn nở.",
  },
  {
    partId: "observation-zone",
    stepNumber: 6,
    shortName: "Đèn khe hơi thủy ngân & vùng khí ¹⁴₇N",
    buttonLabel: "6 · Đèn khe Hg",
    detailFunction:
      "Đèn hồ quang thủy ngân qua thấu kính trụ tạo mặt phẳng sáng ngang cắt qua khoang khí N₂ siêu bão hòa, tán xạ ánh sáng trắng từ các giọt sương ngưng tụ.",
  },
  {
    partId: "stereo-cameras",
    stepNumber: 7,
    shortName: "Cặp máy ảnh lập thể đỉnh buồng",
    buttonLabel: "7 · Máy ảnh lập thể",
    detailFunction:
      "Hai máy ảnh đặt nghiêng góc lập thể phía trên cửa sổ kính chụp đồng thời hơn 23 000 tấm ảnh (~400 000 vệt α), giúp Blackett dựng 3D góc lệch θ_p, θ_O để kiểm nghiệm bảo toàn động lượng.",
  },
  {
    partId: "vapor-tracks",
    stepNumber: 8,
    shortName: "Hệ vết sương ngưng tụ (vệt thẳng / chữ Y)",
    buttonLabel: "8 · Vết sương",
    detailFunction:
      "Dấu vết thực nghiệm của hạt mang điện: đa số là vệt thẳng xuyên qua (Lượt 1), hiếm gặp vết chữ Y (1)–(2)–(3)–(4) chứng minh biến đổi hạt nhân ⁴₂He + ¹⁴₇N → ¹⁷₈O + ¹₁H (Lượt 2).",
  },
] as const;

export const BLACKETT_COMPONENTS: readonly ApparatusComponent[] = [
  {
    id: "chamber-body",
    nameVi: "Xilanh buồng giãn nở khí Nitrogen (N₂)",
    nameEn: "N₂ Expansion Cloud Chamber Cylinder",
    category: "structure",
    pinCode: "C₁",
    pinLabel: "Xilanh N₂",
    pinAccent: "#38bdf8",
    anchor3D: [2.25, 0.48, 1.45],
    explodedOffset: [0, 0.16, 0],
    inspectCameraOffset: [2.4, 1.4, 2.5],
    materialVi: "Thép không gỉ & đồng thau tiện chính xác, rãnh thấm hỗn hợp rượu etylic – nước cất quanh chân thành trong.",
    whatIfRemovedVi: "Khí Nitrogen thất thoát ra ngoài, không duy trì được môi trường bia hạt nhân ¹⁴₇N tinh khiết và hơi bão hòa.",
    role: "Khoang trụ kín chứa khí ¹⁴₇N bão hòa hơi rượu–nước phục vụ chu trình giãn đoạn nhiệt Wilson–Blackett.",
  },
  {
    id: "adiabatic-piston",
    nameVi: "Đế pít-tông giãn đoạn nhiệt phủ nhung đen",
    nameEn: "Black-Velvet Adiabatic Expansion Piston Base",
    category: "control",
    pinCode: "P₀",
    pinLabel: "Pít-tông nhung",
    pinAccent: "#f59e0b",
    anchor3D: [0.25, -0.16, 1.82],
    explodedOffset: [0, -0.95, 0],
    inspectCameraOffset: [2.2, 1.1, 2.6],
    materialVi: "Đĩa đồng thau trượt kín khí trên ty thép mạ crôm, mặt trên căng vải nhung đen hấp thụ ánh sáng > 99%.",
    whatIfRemovedVi: "Không thể hạ nhiệt đoạn nhiệt T₂ = T₁(V₁/V₂)^(γ−1) để tạo hơi quá bão hòa; thiếu nền nhung đen khiến vệt sương trắng bị lóa mờ.",
    role: "Sập nhanh theo cơ cấu van xả làm lạnh tức thời khí N₂ (S ≈ 4,4) và tạo nền tối tuyệt đối để chụp ảnh vết sương.",
  },
  {
    id: "rubber-gasket",
    nameVi: "Vòng gioăng cao su kín khí đỉnh buồng",
    nameEn: "Elastomer Vacuum Sealing Gasket Ring",
    category: "structure",
    pinCode: "G",
    pinLabel: "Gioăng cao su",
    pinAccent: "#4ade80",
    anchor3D: [-1.78, 0.99, 1.28],
    explodedOffset: [0, 0.72, 0],
    inspectCameraOffset: [-2.1, 1.2, 2.2],
    materialVi: "Cao su lưu hóa đàn hồi chịu chênh áp nhanh, ép đồng đều dưới vành bích đồng 12 bu-lông.",
    whatIfRemovedVi: "Không khí ngoài tràn vào qua khe nắp kính ngay khi pít-tông hạ xuống, sinh dòng xoáy làm đứt gãy và biến dạng vệt chữ Y.",
    role: "Đệm kín khí tuyệt đối giữa nắp kính quan sát và miệng trên xilanh giãn nở N₂.",
  },
  {
    id: "observation-window",
    nameVi: "Nắp kính quang học quan sát phía trên",
    nameEn: "Top Borosilicate Observation Glass Lid",
    category: "measurement",
    pinCode: "W",
    pinLabel: "Nắp kính đỉnh",
    pinAccent: "#fbbf24",
    anchor3D: [1.75, 1.08, -1.45],
    explodedOffset: [0, 1.28, 0],
    inspectCameraOffset: [2.0, 1.6, 2.2],
    materialVi: "Kính quang học borosilicate mài phẳng hai mặt chống méo ảnh góc, viền đồng thau khía ren.",
    whatIfRemovedVi: "Hơi rượu–nước thoát hết ra ngoài và không thể thu nhận hình ảnh khôngискаж (không méo quang học) từ phía trên.",
    role: "Cửa sổ trong suốt ở mặt trên buồng sương để mắt và cặp máy ảnh lập thể ghi hình trực tiếp các vết sương.",
  },
  {
    id: "alpha-entry-port",
    nameVi: "Vị trí hạt tới (Nguồn α & khe chuẩn trực)",
    nameEn: "Collimated Alpha Source Entry Port",
    category: "source",
    pinCode: "α",
    pinLabel: "Nguồn hạt α",
    pinAccent: "#fb7185",
    anchor3D: [-2.68, 0.58, 0.06],
    explodedOffset: [-1.08, 0, 0],
    inspectCameraOffset: [-2.2, 1.3, 2.4],
    materialVi: "Ống bọc chì – đồng thau mang nguồn ²¹⁰Po / RaC′ kèm khe chuẩn trực hẹp mở đồng bộ với nhịp pít-tông.",
    whatIfRemovedVi: "Không có chùm hạt đạn α (⁴₂He²⁺) bay vào vùng khí N₂ nên không xuất hiện vệt ion hóa hay phản ứng hạt nhân.",
    role: "Phóng chùm hạt α chuẩn trực bay ngang vào khoang khí Nitrogen đúng thời điểm hơi đạt độ quá bão hòa cực đại.",
  },
  {
    id: "observation-zone",
    nameVi: "Đèn khe thủy ngân & vùng khí ¹⁴₇N siêu bão hòa",
    nameEn: "Mercury Arc Slit Lamp & Supersaturated N₂ Zone",
    category: "collimator",
    pinCode: "Hg",
    pinLabel: "Đèn khe Hg",
    pinAccent: "#fde047",
    anchor3D: [-0.95, 0.62, -2.35],
    explodedOffset: [0, 0, -1.18],
    inspectCameraOffset: [-1.8, 1.4, -2.5],
    materialVi: "Bóng hồ quang hơi thủy ngân cường độ cao đặt trong hộp tản nhiệt thép kèm thấu kính trụ thạch anh tạo chùm sáng phẳng.",
    whatIfRemovedVi: "Các giọt sương vi mô đường kính vài µm không được chiếu sáng ngang (Mie scattering) nên hoàn toàn vô hình trên nền đen.",
    role: "Chiếu chùm sáng phẳng nằm ngang đúng mặt phẳng bay của hạt α để làm rực sáng các chuỗi giọt sương trắng trên nền nhung đen.",
  },
  {
    id: "stereo-cameras",
    nameVi: "Cặp máy ảnh lập thể đỉnh buồng (Blackett 1925)",
    nameEn: "Twin Stereoscopic Overhead Plate Cameras",
    category: "measurement",
    pinCode: "CAM",
    pinLabel: "Máy ảnh lập thể",
    pinAccent: "#22d3ee",
    anchor3D: [0.92, 2.42, -1.05],
    explodedOffset: [0, 1.85, 0],
    inspectCameraOffset: [2.1, 1.1, 2.5],
    materialVi: "Hai thân máy ảnh hộp xếp gắn vật kính đồng thau tiêu cự ngắn đặt lệch góc lập thể trên cổng vòm nhôm.",
    whatIfRemovedVi: "Chỉ nhìn một hình chiếu phẳng thì không đo chính xác được góc không gian 3D (θ_p, θ_O) để kiểm chứng đồng phẳng và bảo toàn động lượng.",
    role: "Chụp đồng thời cặp ảnh lập thể giúp tái tạo tọa độ 3D của đỉnh chữ Y và kiểm chứng p⃗_α = p⃗_O + p⃗_p.",
  },
  {
    id: "vapor-tracks",
    nameVi: "Hệ vết sương ngưng tụ trong buồng",
    nameEn: "Condensation Vapor Tracks (Straight / Y-Fork)",
    category: "detector",
    pinCode: "Y",
    pinLabel: "Vết sương chữ Y",
    pinAccent: "#7dd3fc",
    anchor3D: [1.05, 0.58, -0.3],
    explodedOffset: [0, 0.36, 0],
    inspectCameraOffset: [1.5, 1.6, 2.0],
    materialVi: "Hàng vạn giọt sương rượu–nước ngưng tụ quanh các cặp ion dọc quỹ đạo hạt α, proton ¹₁H và hạt nhân giật lùi ¹⁷₈O.",
    whatIfRemovedVi: "Hạt nhân là đối tượng hạ nguyên tử (~10⁻¹⁵ m) không thể nhìn thấy trực tiếp; không có vết sương thì không quan sát được điểm va chạm (2).",
    role: "Hiện hình trực quan quỹ đạo hạt trước và sau va chạm: vệt α kết thúc tại đỉnh (2) và tách thành đúng 2 nhánh (3), (4).",
  },
] as const;

const VALID_PART_IDS = new Set<string>(BLACKETT_COMPONENTS.map((c) => c.id));

const PRIORITY_ORDER: readonly BlackettPartId[] = [
  "stereo-cameras",
  "alpha-entry-port",
  "vapor-tracks",
  "observation-zone",
  "rubber-gasket",
  "adiabatic-piston",
  "observation-window",
  "chamber-body",
];

export function resolveBlackettRaycastPart(
  hitPartIdsInDepthOrder: readonly string[],
): BlackettPartId | null {
  if (hitPartIdsInDepthOrder.length === 0) return null;
  for (const candidate of PRIORITY_ORDER) {
    if (hitPartIdsInDepthOrder.includes(candidate)) {
      return candidate;
    }
  }
  const first = hitPartIdsInDepthOrder[0];
  return VALID_PART_IDS.has(first) ? (first as BlackettPartId) : null;
}

export const BLACKETT_CAMERA_TARGETS: Record<
  BlackettCameraMode,
  { readonly pos: readonly [number, number, number]; readonly target: readonly [number, number, number]; readonly fov: number }
> = {
  overview: {
    pos: [0.45, 4.15, 5.65],
    target: [0, 0.65, 0],
    fov: 42,
  },
  window: {
    pos: [0, 5.85, 0.04],
    target: [0, 0.45, 0],
    fov: 42,
  },
  port: {
    pos: [-2.85, 2.25, 3.25],
    target: [-0.85, 0.48, 0.05],
    fov: 40,
  },
};

export interface ProjectedPin {
  readonly id: string;
  readonly xPct: number;
  readonly yPct: number;
  readonly visible: boolean;
}

export function decollideProjectedPins(
  pins: readonly ProjectedPin[],
  minDxPct = 19,
  minDyPct = 9,
): readonly ProjectedPin[] {
  const work = pins.map((p) => ({ ...p }));
  const visIdx: number[] = [];
  for (let i = 0; i < work.length; i++) {
    if (work[i].visible) {
      work[i].xPct = Math.max(9, Math.min(91, work[i].xPct));
      work[i].yPct = Math.max(15.5, Math.min(87.5, work[i].yPct));
      visIdx.push(i);
    }
  }

  for (let iter = 0; iter < 28; iter++) {
    let moved = false;
    for (let a = 0; a < visIdx.length; a++) {
      for (let b = a + 1; b < visIdx.length; b++) {
        const ia = visIdx[a];
        const ib = visIdx[b];
        const pa = work[ia];
        const pb = work[ib];
        const dx = pb.xPct - pa.xPct;
        const dy = pb.yPct - pa.yPct;
        if (Math.abs(dx) < minDxPct && Math.abs(dy) < minDyPct) {
          moved = true;
          const overlapX = minDxPct - Math.abs(dx);
          const overlapY = minDyPct - Math.abs(dy);
          if (overlapY <= overlapX * 0.75) {
            const signY = dy === 0 ? (ia < ib ? 1 : -1) : Math.sign(dy);
            const pushY = overlapY * 0.52 + 0.15;
            pa.yPct -= signY * pushY;
            pb.yPct += signY * pushY;
          } else {
            const signX = dx === 0 ? (ia < ib ? 1 : -1) : Math.sign(dx);
            const pushX = overlapX * 0.52 + 0.2;
            pa.xPct -= signX * pushX;
            pb.xPct += signX * pushX;
          }
          pa.xPct = Math.max(9, Math.min(91, pa.xPct));
          pb.xPct = Math.max(9, Math.min(91, pb.xPct));
          pa.yPct = Math.max(15.5, Math.min(87.5, pa.yPct));
          pb.yPct = Math.max(15.5, Math.min(87.5, pb.yPct));
        }
      }
    }
    if (!moved) break;
  }

  return work;
}

export const BLACKETT_V3_STORAGE_KEY = "b22-blackett-v3-state-v1";

export interface BlackettV3PersistedState {
  readonly cameraMode: BlackettCameraMode;
  readonly cutaway: boolean;
  readonly selectedPartId: BlackettPartId | null;
  readonly activeRun: BlackettRunMode;
  readonly completedRuns: readonly BlackettRunMode[];
  readonly standalonePredictionChoice: string;
  readonly standalonePredictionReason: string;
  readonly standalonePredictionLocked: boolean;
  readonly azVerified: boolean;
}

export const INITIAL_BLACKETT_V3_STATE: BlackettV3PersistedState = {
  cameraMode: "overview",
  cutaway: false,
  selectedPartId: null,
  activeRun: "y_fork",
  completedRuns: [],
  standalonePredictionChoice: "",
  standalonePredictionReason: "",
  standalonePredictionLocked: false,
  azVerified: false,
};

export function parseBlackettV3State(
  raw: unknown,
  fallback: BlackettV3PersistedState = INITIAL_BLACKETT_V3_STATE,
): BlackettV3PersistedState {
  if (!raw) return fallback;
  try {
    const obj: Partial<BlackettV3PersistedState> =
      typeof raw === "string"
        ? (JSON.parse(raw) as Partial<BlackettV3PersistedState>)
        : (raw as Partial<BlackettV3PersistedState>);
    if (!obj || typeof obj !== "object") return fallback;

    const cameraMode: BlackettCameraMode =
      obj.cameraMode === "overview" || obj.cameraMode === "window" || obj.cameraMode === "port"
        ? obj.cameraMode
        : fallback.cameraMode;
    const cutaway = typeof obj.cutaway === "boolean" ? obj.cutaway : fallback.cutaway;
    const selectedPartId: BlackettPartId | null =
      typeof obj.selectedPartId === "string" && VALID_PART_IDS.has(obj.selectedPartId)
        ? (obj.selectedPartId as BlackettPartId)
        : null;
    const activeRun: BlackettRunMode =
      obj.activeRun === "straight" || obj.activeRun === "y_fork"
        ? obj.activeRun
        : fallback.activeRun;
    const completedRuns = Array.isArray(obj.completedRuns)
      ? Array.from(
          new Set(
            obj.completedRuns.filter(
              (r): r is BlackettRunMode => r === "straight" || r === "y_fork",
            ),
          ),
        )
      : fallback.completedRuns;

    return {
      cameraMode,
      cutaway,
      selectedPartId,
      activeRun,
      completedRuns,
      standalonePredictionChoice:
        typeof obj.standalonePredictionChoice === "string"
          ? obj.standalonePredictionChoice.slice(0, 80)
          : "",
      standalonePredictionReason:
        typeof obj.standalonePredictionReason === "string"
          ? obj.standalonePredictionReason.slice(0, 600)
          : "",
      standalonePredictionLocked: Boolean(obj.standalonePredictionLocked),
      azVerified: Boolean(obj.azVerified),
    };
  } catch {
    return fallback;
  }
}
