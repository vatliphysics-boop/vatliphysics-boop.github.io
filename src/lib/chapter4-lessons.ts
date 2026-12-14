import type { CanonicalActivityKey, NuclearPhysicsLessonCode } from "./curriculum";
import { validateTeachingPlan, type PlanActivity, type PlanPhase, type TeachingPlan } from "./teaching-plan";

export type LessonStudyPhase = "before" | "in_class" | "after";

export interface StudyPhaseMeta {
  readonly id: LessonStudyPhase;
  readonly shortLabel: string;
  readonly fullLabel: string;
  readonly planPhase: PlanPhase;
}

export const CHAPTER4_PHASES: readonly StudyPhaseMeta[] = [
  {
    id: "before",
    shortLabel: "Trước giờ học",
    fullLabel: "Trước giờ học: Tự nghiên cứu",
    planPhase: "before_class",
  },
  {
    id: "in_class",
    shortLabel: "Trong giờ học",
    fullLabel: "Trong giờ học: Khám phá và thảo luận",
    planPhase: "in_class",
  },
  {
    id: "after",
    shortLabel: "Sau giờ học",
    fullLabel: "Sau giờ học: Vận dụng và đánh giá",
    planPhase: "after_class",
  },
] as const;

export function getPhaseMeta(phase: LessonStudyPhase): StudyPhaseMeta {
  return CHAPTER4_PHASES.find((item) => item.id === phase) ?? CHAPTER4_PHASES[0];
}

export type Chapter4SectionKind =
  | "b21_pre_rutherford"
  | "b21_rutherford_v3"
  | "b21_atomic_models"
  | "b21_structure_size"
  | "b21_symbol_isotopes"
  | "b21_after_transfer"
  | "b22_blackett_track"
  | "b22_conservation"
  | "b22_binding_energy"
  | "b22_fission"
  | "b22_fusion"
  | "b22_after_transfer"
  | "b23_cloud_geiger"
  | "b23_radiation_types"
  | "b23_half_life"
  | "b23_safety"
  | "b23_carbon14"
  | "b24_energy_chain"
  | "b24_reactor_control"
  | "b24_medicine"
  | "b24_bio_food"
  | "b24_after_transfer"
  | "b25_electroscope"
  | "b25_table_25_1"
  | "b25_equations_energy"
  | "b25_after_transfer";

export interface SectionTeacherGuide {
  readonly learningObjective: string;
  readonly projectorStrategy: string;
  readonly openQuestions: readonly string[];
  readonly commonMisconceptions: string;
  readonly noVideoFallback: string;
  readonly completionCriteriaNote: string;
}

export interface LessonGoalsSpec {
  readonly knowledge: string;
  readonly competence: string;
  readonly quality: string;
}

export interface SgkTable21Row {
  readonly elementName: string;
  readonly symbol: string;
  readonly z: number;
  readonly massNumberA: number;
  /** Bán kính nguyên tử theo đơn vị 10⁻¹⁰ m (SGK tr. 94) */
  readonly atomicRadius10m10: string;
  /** Bán kính hạt nhân thực nghiệm theo đơn vị 10⁻¹⁵ m (SGK tr. 94) */
  readonly nuclearRadius10m15: string;
  /** Bán kính tính theo công thức R = 1,2·10⁻¹⁵·A¹/³ (đơn vị 10⁻¹⁵ m) */
  readonly formulaRadius10m15: string;
}

export const SGK_B21_MASS_CONSTANTS = {
  protonKg: "1,67262 × 10⁻²⁷ kg",
  neutronKg: "1,67493 × 10⁻²⁷ kg",
  amuKg: "1,66054 × 10⁻²⁷ kg",
} as const;

/** Đủ 8 dòng Bảng 21.1 — Kích thước của một số hạt nhân (SGK Vật lí 12 Kết nối tri thức, tr. 94) */
export const SGK_TABLE_21_1: readonly SgkTable21Row[] = [
  { elementName: "Hydrogen", symbol: "H", z: 1, massNumberA: 1, atomicRadius10m10: "1,2", nuclearRadius10m15: "0,9", formulaRadius10m15: "1,2" },
  { elementName: "Helium", symbol: "He", z: 2, massNumberA: 4, atomicRadius10m10: "1,4", nuclearRadius10m15: "1,7", formulaRadius10m15: "1,9" },
  { elementName: "Oxigen", symbol: "O", z: 8, massNumberA: 16, atomicRadius10m10: "1,5", nuclearRadius10m15: "2,7", formulaRadius10m15: "3,0" },
  { elementName: "Silicon", symbol: "Si", z: 14, massNumberA: 28, atomicRadius10m10: "2,1", nuclearRadius10m15: "3,1", formulaRadius10m15: "3,6" },
  { elementName: "Sắt", symbol: "Fe", z: 26, massNumberA: 56, atomicRadius10m10: "1,9", nuclearRadius10m15: "3,7", formulaRadius10m15: "4,6" },
  { elementName: "Cadimium", symbol: "Cd", z: 48, massNumberA: 114, atomicRadius10m10: "1,6", nuclearRadius10m15: "4,6", formulaRadius10m15: "5,8" },
  { elementName: "Vàng", symbol: "Au", z: 79, massNumberA: 197, atomicRadius10m10: "1,7", nuclearRadius10m15: "5,4", formulaRadius10m15: "7,0" },
  { elementName: "Uranium", symbol: "U", z: 92, massNumberA: 238, atomicRadius10m10: "1,9", nuclearRadius10m15: "5,9", formulaRadius10m15: "7,4" },
] as const;

export interface Chapter4SectionSpec {
  readonly id: string;
  readonly kind: Chapter4SectionKind;
  readonly phase: LessonStudyPhase;
  readonly title: string;
  readonly shortTocTitle: string;
  readonly sgkPages: string;
  readonly minutes: number;
  /** Hiện tượng học sinh cần khám phá */
  readonly phenomenonPrompt: string;
  /** Bằng chứng học sinh cần ghi lại */
  readonly evidencePrompt: string;
  /** Mã hoạt động mô phỏng chuẩn (giữ nguyên hợp đồng FixedPhysicsActivityRenderer) */
  readonly activityKey?: CanonicalActivityKey;
  /** Gợi ý tổ chức dành riêng cho giáo viên */
  readonly teacherTip: string;
  /** Hướng dẫn sư phạm chi tiết cho Chế độ Giáo viên (tùy chọn) */
  readonly teacherGuide?: SectionTeacherGuide;
  /** Liên kết Video Flow tùy chọn — chỉ hiển thị nút phát khi có URL thật */
  readonly flowVideoUrl?: string;
}

export interface Chapter4LessonSpec {
  readonly code: NuclearPhysicsLessonCode;
  readonly number: number;
  readonly title: string;
  readonly sgkPages: string;
  /** Câu hỏi dẫn ở Kho học liệu và đầu Trang bài học */
  readonly guidingQuestion: string;
  readonly hubHighlight: string;
  readonly lessonGoals?: LessonGoalsSpec;
  readonly sections: readonly Chapter4SectionSpec[];
}

export const CHAPTER4_LESSONS: readonly Chapter4LessonSpec[] = [
  {
    code: "B21",
    number: 21,
    title: "Cấu trúc hạt nhân",
    sgkPages: "SGK tr. 91–95",
    guidingQuestion:
      "Từ những đốm sáng trên màn, làm sao biết nguyên tử có một hạt nhân rất nhỏ?",
    hubHighlight:
      "Bộ thiết bị tán xạ hạt alpha Rutherford V3, đối chiếu 3 mô hình nguyên tử, cấu tạo hạt nhân Silic-28, đủ 8 dòng Bảng 21.1 và đồng vị Hydrogen.",
    lessonGoals: {
      knowledge:
        "Trình bày được thí nghiệm tán xạ hạt alpha của Rutherford (Hình 21.2: R, D, S, M), rút ra mô hình hành tinh nguyên tử; nêu được cấu tạo hạt nhân từ proton và neutron (nucleon), đơn vị amu, công thức R = 1,2·10⁻¹⁵·A¹/³ (m), Bảng 21.1, kí hiệu hạt nhân ᴬᶻX và đồng vị (SGK Vật lí 12, tr. 91–95).",
      competence:
        "Nhận diện được 4 bộ phận R–D–S–M và vị trí (1), (2); khóa dự đoán ban đầu trước giờ học; thực hiện hai lượt đo cùng E khác b trên Rutherford 3D để đối chiếu dự đoán; dựng ²⁸₁₄Si, đọc đủ 8 dòng Bảng 21.1 đúng đơn vị, khảo sát ¹H, ²H, ³H bằng N = A − Z và giải bài toán vận dụng ²⁷₁₃Al.",
      quality:
        "Trung thực giữ nguyên dự đoán ban đầu để đối chiếu khoa học; cẩn trọng với đơn vị vi mô (10⁻¹⁰ m và 10⁻¹⁵ m).",
    },
    sections: [
      {
        id: "b21-pre-setup",
        kind: "b21_pre_rutherford",
        phase: "before",
        title: "Nhận diện bộ thí nghiệm tán xạ hạt alpha và ghi dự đoán",
        shortTocTitle: "Nhận diện thiết bị & dự đoán",
        sgkPages: "tr. 91–92",
        minutes: 15,
        phenomenonPrompt:
          "Tìm hiểu mô hình nguyên tử Thomson ở Hình 21.1 và nhận diện 4 bộ phận R–D–S–M cùng vị trí (1), (2) trên bộ thí nghiệm tán xạ hạt α ở Hình 21.2.",
        evidencePrompt:
          "Ghép đúng vai trò 4 bộ phận R–D–S–M, ghi dự đoán kèm lí do để khóa bản đầu và hoàn thành câu tự kiểm tra Pha 1.",
        teacherTip:
          "Giao trước giờ học (15 phút). Đầu tiết mở nhanh dự đoán đã khóa của học sinh để tạo tình huống mâu thuẫn nhận thức cho Pha 2.",
        teacherGuide: {
          learningObjective:
            "Từ mô hình Thomson (Hình 21.1), nêu được dự đoán kèm lí do về đường đi của hạt α, nhận diện đúng 4 bộ phận R–D–S–M trên Hình 21.2 và phân biệt đốm sáng trên màn S với quỹ đạo giải thích.",
          projectorStrategy:
            "Chiếu sơ đồ Hình 21.1 cạnh Hình 21.2a–21.2b; gọi học sinh đối chiếu bản dự đoán đầu tiên đã khóa.",
          openQuestions: [
            "Nếu điện tích dương trải đều khắp nguyên tử như Hình 21.1 thì hạt α có thể bị bật ngược về vị trí (2) không?",
            "Mắt người quan sát qua kính hiển vi M nhìn thấy gì trực tiếp trên màn S?",
          ],
          commonMisconceptions:
            "Học sinh dễ tưởng mắt nhìn thấy đường bay của hạt α hoặc sửa lại dự đoán ban đầu sau khi xem kết quả. Hệ thống khóa giữ nguyên bản dự đoán chốt lần đầu để đối chiếu ở Pha 2 và Pha 3.",
          noVideoFallback:
            "Hoàn thành trọn vẹn 100% Pha 1 từ sơ đồ Hình 21.1, Hình 21.2a–21.2b và câu hỏi tương tác ngay trên trang mà không phụ thuộc video.",
          completionCriteriaNote:
            "Chỉ ghi nhận hoàn thành khi đủ cả 3 tiêu chí: (1) khóa dự đoán + lí do, (2) ghép đúng 4/4 bộ phận R–D–S–M, (3) trả lời đúng câu tự kiểm tra.",
        },
      },
      {
        id: "b21-rutherford-v3",
        kind: "b21_rutherford_v3",
        phase: "in_class",
        title: "Thí nghiệm tán xạ hạt alpha (Rutherford V3)",
        shortTocTitle: "Thí nghiệm tán xạ hạt alpha",
        sgkPages: "tr. 91–92",
        minutes: 15,
        phenomenonPrompt:
          "Khảo sát thiết bị Rutherford 3D (R–D–S–M, góc toàn cảnh, cắt lớp, qua kính hiển vi tại vị trí (1) và (2)), chạy bắn hạt α tới màn S và lưu hai lượt đo cùng E khác b.",
        evidencePrompt:
          "Lưu độc lập Lượt 1 và Lượt 2 (cùng động năng E, khác tham số va chạm b), đối chiếu ngay với dự đoán đã khóa ở Pha 1 và viết lời giải thích dựa trên kết quả quan sát.",
        activityKey: "rutherford_alpha_scattering",
        teacherTip:
          "Chiếu thiết bị 3D lên màn hình lớp: cho học sinh xoay 360°, chuyển góc Cắt lớp và Qua kính hiển vi M ở vị trí (1) và (2), sau đó bật chế độ Mô hình giải thích để thấy nhãn đường đi và góc lệch θ.",
        teacherGuide: {
          learningObjective:
            "Thực hiện trọn vẹn hai lượt khảo sát cùng E khác b trên thiết bị Rutherford 3D, đối chiếu dự đoán Pha 1 và giải thích 3 câu hỏi thảo luận SGK tr. 92.",
          projectorStrategy:
            "Tắt lớp Mô hình giải thích trước để học sinh chỉ quan sát đốm lóe trên màn S ở vị trí (1) và (2), sau đó bật lớp Mô hình giải thích để phân tích đường đi và góc lệch θ.",
          openQuestions: [
            "Vì sao tần suất đốm lóe ở vị trí (1) lớn nhất còn ở vị trí (2) nhỏ hơn cỡ 10⁴ lần?",
            "Khi giữ nguyên E và giảm b (hạt α đi sát tâm hơn), góc lệch θ thay đổi như thế nào?",
          ],
          commonMisconceptions:
            "Học sinh dễ đổi cả E và b cùng lúc hoặc nhầm 1 tia đơn lẻ với tần suất cả chùm hạt. Giao diện tự cảnh báo lượt cần đo lại khi khác E hoặc trùng b.",
          noVideoFallback:
            "Sử dụng trực tiếp thiết bị Rutherford 3D và phiếu khảo sát hai lượt ngay trên trang.",
          completionCriteriaNote:
            "Hoàn thành khi chọn dự đoán, lưu đủ 2 lượt hợp lệ (cùng E, khác b) và viết lời giải thích.",
        },
      },
      {
        id: "b21-atomic-models",
        kind: "b21_atomic_models",
        phase: "in_class",
        title: "So sánh các mô hình nguyên tử",
        shortTocTitle: "So sánh các mô hình nguyên tử",
        sgkPages: "tr. 91–93",
        minutes: 10,
        phenomenonPrompt:
          "Đối chiếu trên cùng một nguyên tử Hydrogen trung hòa (¹₁H): mô hình Thomson (Hình 21.1), mô hình hành tinh nguyên tử Rutherford (Hình 21.5a) và mô hình đám mây electron (Hình 21.5b).",
        evidencePrompt:
          "Chọn mô hình được chứng minh trực tiếp từ kết quả tán xạ lá vàng, viết câu giải thích và phân biệt với mô hình đám mây electron.",
        teacherTip:
          "Bật “Đặt Thomson – Rutherford cạnh nhau” để thấy điện tích dương thu gọn về hạt nhân nhỏ ở tâm, sau đó chuyển sang Đám mây electron lấy +1 mẫu rồi +100 mẫu.",
        teacherGuide: {
          learningObjective:
            "So sánh được phân bố điện tích dương và mô tả electron giữa Thomson, hành tinh nguyên tử Rutherford và đám mây electron.",
          projectorStrategy:
            "Đặt Thomson – Rutherford song song trước, rồi lấy mẫu vị trí electron ở mô hình đám mây 1s.",
          openQuestions: [
            "Điểm chung cốt lõi về hạt nhân giữa Hình 21.5a và Hình 21.5b là gì?",
            "Mỗi chấm trên đám mây electron biểu diễn điều gì?",
          ],
          commonMisconceptions:
            "Tránh hiểu lầm 1 electron bị nhòe ra thành đám mây vật chất liên tục; đám mây biểu diễn mật độ xác suất có mặt của electron.",
          noVideoFallback:
            "Thao tác trực tiếp trên bàn so sánh 3 mô hình nguyên tử và bảng đối chiếu SGK tr. 91–93.",
          completionCriteriaNote:
            "Hoàn thành khi thao tác trên khung mô phỏng, chọn đúng mô hình Rutherford và lưu câu giải thích.",
        },
      },
      {
        id: "b21-structure-size",
        kind: "b21_structure_size",
        phase: "in_class",
        title: "Cấu tạo và kích thước hạt nhân",
        shortTocTitle: "Cấu tạo & kích thước hạt nhân",
        sgkPages: "tr. 93–94",
        minutes: 15,
        phenomenonPrompt:
          "Vận hành Khối phổ kế Bainbridge – Aston 3D (nguồn ion, bộ lọc vận tốc Wien E⊥B₀, buồng từ trường B) để đo phổ khối các hạt nhân trong Bảng 21.1 và kiểm chứng công thức R = 1,2·10⁻¹⁵·A¹/³ (m).",
        evidencePrompt:
          "Đọc chính xác 8 dòng Bảng 21.1 đúng đơn vị lũy thừa (10⁻¹⁰ m cho nguyên tử, 10⁻¹⁵ m cho hạt nhân) và đối chiếu bán kính hạt nhân theo số khối A.",
        activityKey: "nuclear_structure_builder",
        teacherTip:
          "Cho học sinh chọn nguyên tố trên buồng nguồn ion của khối phổ kế và đối chiếu ngay với 8 dòng Bảng 21.1 đúng đơn vị 10⁻¹⁰ m và 10⁻¹⁵ m.",
        teacherGuide: {
          learningObjective:
            "Nêu được cấu tạo hạt nhân từ proton và neutron, đơn vị amu, đọc đủ 8 dòng Bảng 21.1 đúng đơn vị và vận dụng công thức R = 1,2·10⁻¹⁵·A¹/³ (m).",
          projectorStrategy:
            "Chiếu Khối phổ kế Bainbridge – Aston 3D cạnh Bảng 21.1 tương tác 8 dòng.",
          openQuestions: [
            "Bán kính nguyên tử Silicon lớn gấp bao nhiêu lần bán kính hạt nhân Silicon theo Bảng 21.1?",
            "Khi tăng số khối A trên khối phổ kế, bán kính quỹ đạo ion R = mv/(qB) và bán kính hạt nhân R = r₀·A¹/³ thay đổi như thế nào?",
          ],
          commonMisconceptions:
            "Học sinh hay quên nhân 10⁻¹⁰ m hoặc 10⁻¹⁵ m khi đọc số trong Bảng 21.1. Giao diện buộc kiểm tra đúng đơn vị của cả hai cột.",
          noVideoFallback:
            "Dùng trực tiếp Khối phổ kế Bainbridge – Aston 3D (kèm bản vẽ mặt cắt 2D) và Bảng 21.1 tương tác 8 dòng.",
          completionCriteriaNote:
            "Hoàn thành khi vận hành khối phổ kế và trả lời đúng bài đọc đơn vị Bảng 21.1.",
        },
      },
      {
        id: "b21-symbol-isotopes",
        kind: "b21_symbol_isotopes",
        phase: "in_class",
        title: "Kí hiệu hạt nhân và đồng vị",
        shortTocTitle: "Kí hiệu hạt nhân & đồng vị",
        sgkPages: "tr. 94–95",
        minutes: 12,
        phenomenonPrompt:
          "Nạp mẫu khí tự nhiên (H, C, Ne, Si, U) vào Khối phổ kế Bainbridge – Aston 3D để tách chùm ion thành các đỉnh phổ theo tỉ số m/q, đối chiếu tỉ lệ đồng vị chuẩn IUPAC và kí hiệu ᴬᶻX.",
        evidencePrompt:
          "Tính đúng số neutron N = A − Z cho ba đồng vị ¹₁H, ²₁H, ³₁H và giải thích vì sao các đồng vị tách thành nhiều cung tròn bán kính khác nhau trong từ trường B.",
        activityKey: "isotope_and_nuclear_size",
        teacherTip:
          "Cho học sinh chỉnh từ trường B trên khối phổ kế để quan sát các đồng vị ¹²C–¹³C hoặc ²⁰Ne–²¹Ne–²²Ne tách vạch trên dải cốc Faraday.",
        teacherGuide: {
          learningObjective:
            "Viết và đọc đúng kí hiệu ᴬᶻX, tính N = A − Z và giải thích nguyên tắc thực nghiệm phát hiện đồng vị bằng khối phổ kế.",
          projectorStrategy:
            "Chiếu góc Mặt cắt buồng từ trường B của khối phổ kế để thấy rõ các cung tròn bán kính R ∝ A của từng đồng vị.",
          openQuestions: [
            "Ba đồng vị ¹₁H, ²₁H, ³₁H có cùng điện tích +e và cùng vận tốc qua bộ lọc Wien, vì sao lại đập vào các vị trí khác nhau trên bản thu phổ khối?",
            "Tại sao các chất cấu tạo từ cùng một nguyên tố nhưng khối lượng riêng vẫn có thể khác nhau?",
          ],
          commonMisconceptions:
            "Học sinh dễ nhầm chỉ số trên A là số neutron thay vì tổng số nucleon (phải tính N = A − Z).",
          noVideoFallback:
            "Thực hành trực tiếp trên Khối phổ kế Bainbridge – Aston 3D và phiếu tính N = A − Z.",
          completionCriteriaNote:
            "Hoàn thành khi khảo sát phổ đồng vị trên khối phổ kế và tính đúng N = A − Z cho ¹H, ²H, ³H.",
        },
      },
      {
        id: "b21-after-transfer",
        kind: "b21_after_transfer",
        phase: "after",
        title: "Kiểm tra, đánh giá: Thay lá vàng bằng lá nhôm mỏng ²⁷₁₃Al",
        shortTocTitle: "Kiểm tra, đánh giá (²⁷₁₃Al)",
        sgkPages: "tr. 95 · Vận dụng",
        minutes: 15,
        phenomenonPrompt:
          "Vận dụng sang tình huống mới: giữ nguyên nguồn phát α nhưng thay lá vàng ¹⁹⁷₇₉Au bằng lá nhôm mỏng ²⁷₁₃Al.",
        evidencePrompt:
          "Tính Z, N, bán kính gần đúng R của hạt nhân ²⁷₁₃Al, so sánh góc tán xạ với lá vàng, đối chiếu dự đoán Pha 1, nộp bài và xem phản hồi đã lưu.",
        teacherTip:
          "Giao ở Pha 3 (Sau giờ học). Học sinh nộp câu trả lời, nhận phản hồi chi tiết từng ý và mở lại được kết quả đã lưu sau khi tải lại trang.",
        teacherGuide: {
          learningObjective:
            "Chuyển giao kiến thức cấu trúc hạt nhân và tán xạ hạt α sang hạt nhân ²⁷₁₃Al và tự phản tư đối chiếu dự đoán ban đầu.",
          projectorStrategy:
            "Dùng làm phiếu đánh giá cuối bài; kiểm tra việc học sinh mở lại kết quả đã lưu để thảo luận lỗi sai phổ biến.",
          openQuestions: [
            "Vì sao thay lá vàng (Z = 79) bằng lá nhôm (Z = 13) thì góc lệch của hạt α ở cùng (E, b) lại giảm mạnh?",
            "Bán kính gần đúng của hạt nhân ²⁷₁₃Al bằng bao nhiêu femtômét?",
          ],
          commonMisconceptions:
            "Học sinh hay nghĩ hạt nhân nhôm nhẹ hơn nên đẩy hạt α lệch mạnh hơn; cần nhắc lực đẩy Coulomb tỉ lệ thuận với điện tích hạt nhân +Ze.",
          noVideoFallback:
            "Phiếu vận dụng tương tác có lưu trữ bền vững localStorage và phản hồi từng câu.",
          completionCriteriaNote:
            "Hoàn thành khi nộp đúng Z = 13, N = 14, R ≈ 3,6 fm, chọn đúng chiều thay đổi góc lệch và ghi nhận xét phản tư.",
        },
      },
    ],
  },
  {
    code: "B22",
    number: 22,
    title: "Phản ứng hạt nhân và năng lượng liên kết",
    sgkPages: "SGK tr. 96–103",
    guidingQuestion:
      "Vì sao vết sương trong buồng Blackett tách làm hai nhánh chữ Y và phần khối lượng hụt đi của hạt nhân chuyển thành gì?",
    hubHighlight:
      "Buồng sương Blackett 3D (Hình 22.1–22.2), bảo toàn A & Z, Khối phổ kế bẫy Penning & Phổ kế γ bắt neutron, Buồng phân hạch Hahn–Frisch và lò Tokamak nhiệt hạch D+T / D+D.",
    lessonGoals: {
      knowledge:
        "Phân biệt được sơ đồ thí nghiệm Rutherford (Hình 22.1) với ảnh vết buồng sương Blackett (Hình 22.2); phát biểu định luật bảo toàn số nucleon A và điện tích Z; viết công thức độ hụt khối Δm, năng lượng liên kết Eₗₖ = Δm·c², năng lượng liên kết riêng Eₗₖᵣ = Eₗₖ/A và nêu bản chất phản ứng phân hạch, tổng hợp hạt nhân (SGK Vật lí 12 KNTT, tr. 96–103).",
      competence:
        "Vận hành buồng sương Blackett 3D chạy lượt vệt thẳng và vết chữ Y (1)→(2)→(3)→(4), khóa dự đoán trước khi mở giải thích; đo khối lượng hạt nhân bằng bẫy Penning và đỉnh γ 2,2246 MeV của phản ứng ¹H(n,γ)²H; khảo sát khối làm chậm Paraffin trên buồng phân hạch Hahn–Frisch (k < 1, k = 1, k > 1) và buồng từ trường hình xuyến Tokamak cho kênh D+T, D+D.",
      quality:
        "Rèn tác phong tôn trọng bằng chứng thực nghiệm lịch sử (Rutherford 1919, Blackett 1925, Chadwick–Goldhaber 1934, Hahn–Frisch 1939), cẩn trọng khi đối chiếu đơn vị và nguồn dữ liệu hạt nhân.",
    },
    sections: [
      {
        id: "b22-blackett-track",
        kind: "b22_blackett_track",
        phase: "before",
        title: "Buồng sương Blackett 3D: Đối chiếu Hình 22.1 – 22.2 và vết phân nhánh chữ Y",
        shortTocTitle: "Buồng sương Blackett 3D",
        sgkPages: "tr. 96–97",
        minutes: 12,
        phenomenonPrompt:
          "Khảo sát buồng sương Blackett 3D ở góc toàn cảnh và góc cửa sổ quan sát; chạy lại lượt vệt thẳng và lượt vết chữ Y (1)→(2)→(3)→(4), đối chiếu Hình 22.1 (Rutherford) với Hình 22.2 (Blackett 1925).",
        evidencePrompt:
          "Nhập lí do và khóa dự đoán ban đầu trước khi mở giải thích nhánh (3) proton ¹₁H, nhánh (4) oxygen-17 ¹⁷₈O; kiểm tra tổng A, Z hai vế, ghép 4 chi tiết và làm câu tự kiểm tra.",
        teacherTip:
          "Giao trước giờ học (12 phút): cho học sinh tự quan sát vệt α kết thúc tại đỉnh (2) trên buồng sương 3D và khóa dự đoán trước khi mở lời giải thích của Blackett.",
        teacherGuide: {
          learningObjective:
            "Nhận diện được cấu tạo buồng sương Blackett 3D (vỏ buồng, cửa sổ quan sát, cổng hạt tới, vùng quan sát); phân biệt Hình 22.1 và Hình 22.2 SGK tr. 96; giải thích vết chữ Y theo phương trình ⁴₂He + ¹⁴₇N → ¹⁷₈O + ¹₁H.",
          projectorStrategy:
            "Chiếu buồng sương Blackett 3D ở góc cửa sổ quan sát, chạy Lượt 1 (vệt thẳng) rồi Lượt 2 (vết chữ Y hiện tuần tự 1→2→3→4) và đối chiếu các dự đoán đã khóa của học sinh.",
          openQuestions: [
            "Vì sao sau đỉnh va chạm (2) chỉ có hai nhánh (3) và (4) tạo hình chữ Y mà không còn nhánh thứ ba của hạt α bay tiếp?",
            "Dựa vào độ mảnh – dài của nhánh (3) và độ đậm – ngắn của nhánh (4), nhánh nào là proton ¹₁H, nhánh nào là hạt nhân ¹⁷₈O?",
          ],
          commonMisconceptions:
            "Học sinh dễ nghĩ phản ứng hạt nhân bảo toàn nguyên tố như phản ứng hóa học hoặc nhầm nhánh đậm ngắn (4) là hạt α đi tiếp. Cách gỡ: Đặt phần giải thích ngay sau bước khóa dự đoán và kiểm tra Z: 2 + 7 = 8 (Oxygen) + 1 (Hydrogen).",
          noVideoFallback:
            "Hoàn thành trọn vẹn Pha 1 bằng mô hình buồng sương Blackett 3D (kèm sơ đồ dự phòng khi thiếu WebGL) và đối chiếu Hình 22.1–22.2 ngay trên trang.",
          completionCriteriaNote:
            "Hoàn thành khi học sinh đã khóa dự đoán kèm lí do, ghép đúng 4/4 chi tiết vết chữ Y và trả lời đúng câu tự kiểm tra Pha 1.",
        },
      },
      {
        id: "b22-conservation",
        kind: "b22_conservation",
        phase: "in_class",
        title: "Bảo toàn số khối A và điện tích Z trong phản ứng hạt nhân",
        shortTocTitle: "Bảo toàn số khối & điện tích",
        sgkPages: "tr. 97–98",
        minutes: 10,
        phenomenonPrompt:
          "Lấy lại dự đoán đã khóa ở Pha 1; phân biệt phản ứng hạt nhân tự phát với phản ứng hạt nhân kích thích và kiểm tra bảo toàn số nucleon A, điện tích Z.",
        evidencePrompt:
          "Đối chiếu dự đoán Pha 1 với phương trình Blackett và cân bằng đúng các phương trình phản ứng hạt nhân.",
        activityKey: "nuclear_reaction_balancer",
        teacherTip:
          "Lưu ý học sinh neutron (¹₀n) có Z = 0, A = 1; electron (⁰₋₁e) có Z = −1, A = 0; khối lượng nghỉ KHÔNG bảo toàn.",
        teacherGuide: {
          learningObjective:
            "Phân loại được phản ứng hạt nhân tự phát và kích thích; vận dụng định luật bảo toàn số khối A và bảo toàn điện tích Z để xác định hạt chưa biết.",
          projectorStrategy:
            "Mở khung Đối chiếu dự đoán Pha 1 ở đầu mục để nối liền từ vết chữ Y Blackett sang quy tắc tổng quát ∑A và ∑Z trên bộ cân bằng phương trình.",
          openQuestions: [
            "Trong phản ứng hạt nhân, số proton riêng lẻ và số neutron riêng lẻ có nhất thiết bảo toàn không, hay chỉ tổng số nucleon A bảo toàn?",
            "Điểm khác nhau cốt lõi giữa phân rã tự phát của ²³⁸₉₂U và phản ứng bắn phá ¹⁴₇N bằng hạt α là gì?",
          ],
          commonMisconceptions:
            "Học sinh hay áp dụng nhầm bảo toàn khối lượng nghỉ hoặc quên Z = −1 của hạt β⁻ (⁰₋₁e).",
          noVideoFallback:
            "Dùng bảng phân loại 2 nhóm phản ứng hạt nhân và bộ cân bằng phương trình tương tác trực tiếp trên trang.",
          completionCriteriaNote:
            "Hoàn thành khi học sinh cân bằng chính xác các phương trình và phân loại đúng phản ứng hạt nhân.",
        },
      },
      {
        id: "b22-binding-energy",
        kind: "b22_binding_energy",
        phase: "in_class",
        title: "Độ hụt khối Δm, năng lượng liên kết Eₗₖ và đồ thị Eₗₖᵣ = Eₗₖ/A",
        shortTocTitle: "Bẫy Penning & đồ thị Eₗₖ/A",
        sgkPages: "tr. 98–100",
        minutes: 15,
        phenomenonPrompt:
          "Đo tần số cyclotron ω_c = qB/m trên Khối phổ kế bẫy Penning siêu chính xác và đỉnh quang điện tia γ E_γ = 2,2246 MeV của phản ứng ¹₁H(n, γ)²₁H trên phổ kế MCA để xác định Δm, Eₗₖ và đường cong độ bền vững Eₗₖᵣ = Eₗₖ/A.",
        evidencePrompt:
          "Xác định Δm, Eₗₖ, Eₗₖᵣ = Eₗₖ/A từ số đọc máy đo tần số / phổ kế MCA và chỉ ra vùng bền vững nhất quanh ⁵⁶₂₆Fe (~8,8 MeV/nucleon).",
        activityKey: "binding_energy_lab",
        teacherTip:
          "Giải thích rõ trong phòng thí nghiệm thực tế các nhà vật lí đo khối lượng ion bằng tần số cyclotron trong từ trường siêu dẫn và đo phổ tia γ bắt neutron chứ không dùng cân cơ học.",
        teacherGuide: {
          learningObjective:
            "Tính được độ hụt khối Δm, năng lượng liên kết Eₗₖ = Δm·c² và dùng năng lượng liên kết riêng Eₗₖᵣ = Eₗₖ/A để so sánh độ bền vững hạt nhân.",
          projectorStrategy:
            "Chuyển đổi giữa chế độ Bẫy Penning (đo ω_c của ⁴He, ⁵⁶Fe, ²³⁵U) và chế độ Phổ kế γ bắt neutron (đỉnh 2,2246 MeV của ²H) trên bàn thí nghiệm 3D.",
          openQuestions: [
            "Từ đỉnh tia γ 2,2246 MeV thu được khi proton bắt neutron chậm tạo hạt nhân ²₁H, ta suy ra độ hụt khối Δm của Deuteron bằng cách nào?",
            "Hạt nhân ²³⁵₉₂U có Eₗₖ lớn hơn nhiều so với ⁵⁶₂₆Fe, vì sao ⁵⁶₂₆Fe lại bền vững hơn?",
          ],
          commonMisconceptions:
            "Học sinh hay đánh giá độ bền dựa vào Eₗₖ thay vì Eₗₖ/A hoặc cộng/trừ nhầm đơn vị u và MeV/c².",
          noVideoFallback:
            "Sử dụng trực tiếp Hệ bẫy Penning & phổ kế γ bắt neutron 3D (có bản vẽ mặt cắt 2D) và đường cong Eₗₖ/A ngay trên trang.",
          completionCriteriaNote:
            "Hoàn thành khi học sinh đo thử ở cả hai chế độ bẫy Penning và phổ kế γ, đối chiếu ⁵⁶Fe với ²³⁵U.",
        },
      },
      {
        id: "b22-fission",
        kind: "b22_fission",
        phase: "in_class",
        title: "Phản ứng phân hạch hạt nhân ²³⁵₉₂U (k < 1, k = 1, k > 1)",
        shortTocTitle: "Buồng phân hạch & hệ số k",
        sgkPages: "tr. 100–102",
        minutes: 12,
        phenomenonPrompt:
          "Đẩy khối sáp Paraffin làm chậm neutron vào giữa nguồn Am–Be và Buồng ion hóa phân hạch Hahn–Frisch để quan sát xung điện áp khổng lồ (~165 MeV) trên dao động ký, sau đó khảo sát bó thanh nhiên liệu ở k < 1, k = 1, k > 1.",
        evidencePrompt:
          "So sánh tốc độ xung phân hạch khi có/không có chất làm chậm Paraffin và giải thích sự phát triển dây chuyền ở ba chế độ k < 1, k = 1, k > 1.",
        activityKey: "nuclear_fission",
        teacherTip:
          "Cho học sinh kéo khối Paraffin ra/vào để thấy trực tiếp vì sao neutron nhiệt gây phân hạch ²³⁵U hiệu quả gấp hàng trăm lần neutron nhanh.",
        teacherGuide: {
          learningObjective:
            "Mô tả được cơ chế phân hạch hạt nhân nặng qua ²³⁶₉₂U*, vai trò chất làm chậm và phân tích ba chế độ phản ứng dây chuyền k < 1, k = 1, k > 1.",
          projectorStrategy:
            "Chiếu màn hình dao động ký của buồng phân hạch Hahn–Frisch (so sánh xung mảnh vỡ ~165 MeV với gợn nền hạt α ~4,8 MeV), rồi chuyển sang bó thanh nhiên liệu khảo sát k.",
          openQuestions: [
            "Vì sao khi đẩy khối Paraffin vào giữa nguồn neutron và buồng phủ ²³⁵U thì tần suất xung lớn trên dao động ký lại tăng vọt?",
            "Trong lò phản ứng điện hạt nhân, người ta phải giữ hệ số nhân neutron ở chế độ nào?",
          ],
          commonMisconceptions:
            "Học sinh hay quên cộng 1 neutron tới ở vế trái (1 + 235 = 236) hoặc đồng nhất số neutron phát ra mỗi phân hạch với hệ số nhân k.",
          noVideoFallback:
            "Sử dụng trực tiếp Buồng phân hạch Hahn–Frisch & khay bó nhiên liệu (kèm bản vẽ mặt cắt 2D).",
          completionCriteriaNote:
            "Hoàn thành khi thử nghiệm khối làm chậm Paraffin và khảo sát các chế độ hệ số nhân k.",
        },
      },
      {
        id: "b22-fusion",
        kind: "b22_fusion",
        phase: "in_class",
        title: "Phản ứng tổng hợp hạt nhân (nhiệt hạch): So sánh kênh D+T và D+D",
        shortTocTitle: "Lò Tokamak 3D (D+T & D+D)",
        sgkPages: "tr. 102–103",
        minutes: 8,
        phenomenonPrompt:
          "Điều chỉnh từ trường giam giữ B (cuộn Toroidal chữ D) và công suất gia nhiệt NBI/ICRH trên lò Tokamak 3D để đưa plasma D–T / D–D đạt 10⁷ – 10⁸ K thỏa tiêu chuẩn Lawson và đọc hệ số khuếch đại năng lượng Q.",
        evidencePrompt:
          "Vận hành lò Tokamak đạt chế độ cháy nhiệt hạch và đối chiếu phương trình, năng lượng tỏa ra của hai kênh D+T (17,6 MeV) và D+D (~4,0 MeV SGK / 3,27 MeV CODATA).",
        activityKey: "nuclear_fusion",
        teacherTip:
          "Đối chiếu rõ con số làm tròn ~4 MeV trong SGK tr. 102 (kênh D+D của Oliphant) với giá trị 3,27 MeV từ bảng khối lượng nguyên tử AME2020/CODATA và kênh D+T (17,6 MeV).",
        teacherGuide: {
          learningObjective:
            "Giải thích được điều kiện xảy ra phản ứng nhiệt hạch (nhiệt độ 10⁷ – 10⁸ K, giam giữ từ trường thỏa tiêu chuẩn Lawson) và so sánh hai kênh D+D, D+T.",
          projectorStrategy:
            "Bật mặt cắt 270° lò Tokamak để thấy dòng plasma xoắn ốc tách khỏi vách kim loại khi tăng B và công suất gia nhiệt.",
          openQuestions: [
            "Vì sao ở 10⁸ K không vật liệu rắn nào chịu nổi, con người phải dùng lồng từ trường hình xuyến Tokamak để giam giữ plasma?",
            "So sánh sản phẩm và năng lượng tỏa ra giữa hai kênh D+D và D+T?",
          ],
          commonMisconceptions:
            "Học sinh hay nhầm lẫn sản phẩm và năng lượng tỏa ra giữa hai kênh D+D (³₂He + n, ~4 MeV SGK / 3,27 MeV) và D+T (⁴₂He + n, 17,6 MeV).",
          noVideoFallback:
            "Sử dụng trực tiếp lò Tokamak 3D (kèm bản vẽ mặt cắt 2D) và bảng đối chiếu nguồn D+D, D+T.",
          completionCriteriaNote:
            "Hoàn thành khi điều chỉnh B và gia nhiệt trên lò Tokamak đạt ngưỡng nhiệt hạch cho D+T và D+D.",
        },
      },
      {
        id: "b22-after-transfer",
        kind: "b22_after_transfer",
        phase: "after",
        title: "Kiểm tra, đánh giá: Vận dụng bảo toàn A, Z và đọc đồ thị Eₗₖ/A",
        shortTocTitle: "Kiểm tra, đánh giá",
        sgkPages: "tr. 103 · Vận dụng",
        minutes: 12,
        phenomenonPrompt:
          "Vận dụng định luật bảo toàn số khối A, điện tích Z và đồ thị năng lượng liên kết riêng Eₗₖᵣ = Eₗₖ/A để giải bài tập vận dụng và đối chiếu lại dự đoán gốc ở Pha 1.",
        evidencePrompt:
          "Nộp bài làm gồm số neutron thứ cấp k, lập luận từ đồ thị Eₗₖ/A và nhận xét đối chiếu dự đoán gốc; nhận phản hồi chi tiết và khôi phục sau khi tải lại trang.",
        teacherTip:
          "Kiểm tra khả năng tự rà soát khi nộp thiếu thông tin và đối chiếu tiến bộ nhận thức từ Pha 1 sang Pha 3.",
        teacherGuide: {
          learningObjective:
            "Vận dụng kết hợp bảo toàn A, Z và đồ thị Eₗₖ/A để giải bài toán phản ứng hạt nhân và giải thích cơ chế tỏa năng lượng.",
          projectorStrategy:
            "Chiếu phản hồi mẫu cho trường hợp nộp thiếu và trường hợp hoàn chỉnh để rèn kĩ năng trình bày lập luận vật lí.",
          openQuestions: [
            "Vì sao tổng số nucleon A bảo toàn nhưng tổng khối lượng nghỉ của các hạt sản phẩm trong phản ứng tỏa năng lượng lại nhỏ hơn trước phản ứng?",
          ],
          commonMisconceptions:
            "Học sinh viết nhầm “số khối A hụt đi biến thành năng lượng” thay vì độ hụt khối lượng nghỉ Δm.",
          noVideoFallback:
            "Thực hiện trực tiếp phiếu vận dụng có phản hồi tức thời và lưu bền vững trên trình duyệt.",
          completionCriteriaNote:
            "Hoàn thành khi nộp đúng k = 2, chọn đúng giải thích theo đồ thị Eₗₖ/A và ghi nhận xét đối chiếu dự đoán Pha 1.",
        },
      },
    ],
  },
  {
    code: "B23",
    number: 23,
    title: "Hiện tượng phóng xạ",
    sgkPages: "SGK tr. 104–110",
    guidingQuestion:
      "Không biết lúc nào một hạt nhân riêng lẻ phân rã, làm sao ta vẫn dự đoán chính xác độ phóng xạ của cả mẫu theo thời gian?",
    hubHighlight:
      "Bộ đếm Geiger–Müller 3D (Hình 23.2 & Bảng 23.1), buồng sương & vùng trường 3D lệch tia α–β⁻–β⁺–γ, bán rã 3D đồng bộ N(t)/H(t), biển cảnh báo Hình 23.8 và định tuổi ¹⁴₆C.",
    lessonGoals: {
      knowledge:
        "Nêu được bản chất tự phát và ngẫu nhiên của hiện tượng phóng xạ qua thí nghiệm đếm xung Geiger–Müller (Hình 23.2, Bảng 23.1) và vết buồng sương; phân biệt bản chất, khả năng ion hóa, độ đâm xuyên và chiều lệch trong điện trường, từ trường của tia α, β⁻, β⁺, γ; viết được công thức định luật phóng xạ N(t), độ phóng xạ H(t) (đơn vị Bq), nhận diện biển cảnh báo phóng xạ và 3 nguyên tắc an toàn bức xạ (SGK Vật lí 12 KNTT, tr. 104–110).",
      competence:
        "Khóa dự đoán trước giờ học; thao tác trên bộ đếm Geiger–Müller 3D (đặt lại → đo 5 giây → đọc số xung → lưu các lượt độc lập và đối chiếu Bảng 23.1); bật/đảo cực điện trường và từ trường 3D để kiểm chứng chiều lệch α, β⁻, β⁺ và đường truyền thẳng của γ; khảo sát bán rã đồng bộ hạt 3D – bảng – đồ thị N(t)/H(t) và giải bài toán định tuổi ¹⁴₆C.",
      quality:
        "Hình thành ý thức tuân thủ nghiêm ngặt biển cảnh báo và ba nguyên tắc an toàn bức xạ (Thời gian – Khoảng cách – Che chắn) trong học tập, y tế và đời sống.",
    },
    sections: [
      {
        id: "b23-cloud-geiger",
        kind: "b23_cloud_geiger",
        phase: "before",
        title:
          "Trước giờ học (25–30 phút): Video có câu hỏi nhúng (2 lựa chọn), Alpha/Beta Decay, Ống đếm Geiger 3D/2D & Quiz 6 câu",
        shortTocTitle: "Trước giờ (25–30′): Video nhúng, Alpha/Beta & Quiz 6 câu",
        sgkPages: "tr. 104–108",
        minutes: 28,
        phenomenonPrompt:
          "Khóa dự đoán ban đầu; chọn xem Phim hoạt hình 2D 7′40″ hoặc Video thuyết minh sẵn trong web (tự dừng ở 4 câu hỏi nhúng); dự đoán hạt nhân con trên Alpha/Beta Decay 2D, đo ống đếm Geiger–Müller 3D/2D, ghi Checkpoint và hoàn thành Quiz 6 câu.",
        evidencePrompt:
          "Nộp phiếu dự đoán khóa trước khi xem, hoàn thành 4 câu hỏi nhúng video, Checkpoint câu hỏi gửi giáo viên và điểm Quiz 6 câu lần đầu.",
        activityKey: "geiger_random_decay",
        teacherTip:
          "Trước giờ học (25–30 phút theo Bảng 3): Giáo viên có thể bấm nút Cá nhân hóa ngay trên đầu bước này để chọn giao Video hoạt hình 2D, Video thuyết minh MP4 (hoặc cả hai) và theo dõi lỗi phổ biến trước khi vào Tiết 1.",
        teacherGuide: {
          learningObjective:
            "Nhận biết tính tự phát, ngẫu nhiên của phân rã phóng xạ; chuẩn bị khái niệm chu kì bán rã T, hằng số phóng xạ λ và độ phóng xạ H.",
          projectorStrategy:
            "Đầu Tiết 1, giáo viên tổng hợp nhanh tỉ lệ dự đoán ban đầu, câu hỏi phổ biến ở mục Checkpoint và các câu sai nhiều ở Quiz 6 câu để dẫn dắt hoạt động mô phỏng nhóm.",
          openQuestions: [
            "Trên Bảng 23.1 SGK, hai khoảng 5–10 s (3 xung) và 15–20 s (0 xung) đều dài đúng 5 giây và giữ nguyên mẫu phóng xạ — vì sao số xung lại khác nhau?",
            "Sau một chu kì bán rã T, ta có biết chắc một hạt nhân cụ thể đã phân rã hay chưa không?",
          ],
          commonMisconceptions:
            "Học sinh dễ nghĩ nguồn phóng xạ phát tia đều đặn như nhịp đồng hồ, hoặc nghĩ sau 1 chu kì bán rã một hạt nhân còn lại “nửa hạt nhân”.",
          noVideoFallback:
            "Có sẵn đồng thời Phim hoạt hình 2D chạy trực tiếp trên Canvas không phụ thuộc tệp video ngoài, bộ đếm Geiger–Müller 3D/2D và mô phỏng Alpha/Beta Decay 2D.",
          completionCriteriaNote:
            "Hoàn thành khi học sinh khóa phiếu dự đoán, trả lời các câu hỏi nhúng, lưu Checkpoint và nộp Quiz 6 câu.",
        },
      },
      {
        id: "b23-half-life",
        kind: "b23_half_life",
        phase: "in_class",
        title:
          "Trên lớp – Tiết 1 (45 phút): Mô phỏng bán rã 3D/2D nhiều lượt, so sánh một hạt với tập hợp lớn & đọc đồ thị x = x₀e^(−λt)",
        shortTocTitle: "Tiết 1 (45′): Chạy lặp nhiều lượt & Đồ thị x = x₀e^(−λt)",
        sgkPages: "tr. 107–109",
        minutes: 45,
        phenomenonPrompt:
          "Nhóm dự đoán trước N(T), vận hành Tháp chì tinh thể phóng xạ 3D/2D đồng bộ Scaler N(t), H(t) và bàn chạy lặp nhiều lượt với N₀ = 1 (một hạt), N₀ = 10 (mẫu nhỏ), N₀ = 1 000 (tập hợp lớn) để lập bảng và đọc đồ thị.",
        evidencePrompt:
          "Lập bảng dữ liệu các lượt chạy, đối chiếu đường thực nghiệm với hàm mũ x = x₀e^(−λt) và viết giải thích nhóm vì sao không đoán trước được thời điểm phân rã của 1 hạt nhưng mô tả được quy luật của mẫu lớn.",
        activityKey: "radioactive_decay_half_life",
        teacherTip:
          "Trong Tiết 1, giáo viên không dùng mô phỏng như màn trình diễn: yêu cầu học sinh dự đoán trước mỗi lượt chạy, thao tác lặp lại, ghi bảng dữ liệu rồi gợi hỏi để kết nối với biểu diễn hàm mũ x = x₀e^(−λt).",
        teacherGuide: {
          learningObjective:
            "Từ dữ liệu nhiều lượt chạy mô phỏng, rút ra tính ngẫu nhiên của từng hạt nhân và quy luật thống kê của tập hợp lớn; lập và đọc đồ thị phân rã, kết nối với x = x₀e^(−λt).",
          projectorStrategy:
            "Cho các nhóm đối chiếu bảng số liệu N₀ = 10 (dao động mạnh) với N₀ = 1 000 (hội tụ sát 0,50) và đường bán logarit ln N(t) trên sơ đồ 2D/3D.",
          openQuestions: [
            "Nếu theo dõi riêng hạt nhân #1 qua nhiều lượt chạy, nó có phân rã ở cùng một thời điểm không? Vì sao cả mẫu lớn lại bám sát đường cong x = x₀e^(−λt)?",
            "Một nhóm chạy 10 hạt sau 1T còn 7 hạt — kết quả này có chứng tỏ chu kì bán rã T đã thay đổi không?",
          ],
          commonMisconceptions:
            "Học sinh thường tưởng mẫu 10 hạt bắt buộc phải còn đúng 5 hạt sau 1T, hoặc sau 2T mẫu mất hết 100% hạt nhân mẹ.",
          noVideoFallback:
            "Sử dụng đồng bộ Tháp chì bán rã 3D PBR, Sơ đồ 2D (biểu đồ cột, đường mũ, bán logarit) và Bàn thu thập dữ liệu nhiều lượt chạy ngay trên trang.",
          completionCriteriaNote:
            "Hoàn thành khi nhóm thực hiện các lượt chạy có dự đoán trước, lập bảng dữ liệu và lưu lời giải thích nhóm.",
        },
      },
      {
        id: "b23-radiation-types",
        kind: "b23_radiation_types",
        phase: "in_class",
        title:
          "Trên lớp – Tiết 2A (25 phút): Bài tập định lượng H = λN, Trường Điện – Từ 3D/2D tách tia & Card sorting α, β, γ",
        shortTocTitle: "Tiết 2A (25′): Bài tập H = λN, Tách tia & Card sorting",
        sgkPages: "tr. 105–109",
        minutes: 25,
        phenomenonPrompt:
          "Nối biểu diễn vi mô với phương trình H = λN và đồ thị; giải bài tập định lượng H = λN, chu kì bán rã (có gợi ý từng bước); khảo sát vùng trường Điện – Từ 3D/2D và xếp 14 thẻ Card sorting phân biệt α, β, γ.",
        evidencePrompt:
          "Hoàn thành lời giải các bài tập định lượng được giao và lập bảng so sánh chuẩn hóa bản chất, độ đâm xuyên tương đối của bức xạ α, β, γ.",
        activityKey: "radiation_properties",
        teacherTip:
          "Giáo viên phản hồi các sai lầm phổ biến (quên đổi T ra giây khi tính H theo Bq; nhầm phần còn lại với phần đã phân rã) và chuẩn hóa thuật ngữ bản chất, khả năng đâm xuyên tương đối của α, β, γ.",
        teacherGuide: {
          learningObjective:
            "Vận dụng được H = λN và chu kì bán rã T; phân biệt bản chất, điện tích, sự lệch trong điện/từ trường và khả năng đâm xuyên tương đối của bức xạ alpha, beta, gamma.",
          projectorStrategy:
            "Theo dõi số bước gợi ý học sinh mở ở bài tập H = λN để chữa đúng chỗ vướng, sau đó dùng Vùng trường 3D/2D kiểm chứng bảng Card sorting của học sinh.",
          openQuestions: [
            "Khi tính độ phóng xạ H = (ln 2 / T)·N theo đơn vị Becquerel (Bq), chu kì bán rã T phải quy đổi về đơn vị nào?",
            "Vì sao hạt α mang điện +2e nhưng trong cùng vùng trường lại lệch ít hơn hạt β⁺ (+e)?",
          ],
          commonMisconceptions:
            "Học sinh hay quên đổi ngày/giờ/năm sang giây khi tính H (Bq), nhầm “75% đã phân rã” với “còn 75%”, hoặc vẽ tia α cong gắt hơn tia β.",
          noVideoFallback:
            "Kết hợp bàn bài tập định lượng tự chẩn đoán lỗi, Vùng trường 3D PBR + Sơ đồ 2D quy tắc bàn tay trái và trò chơi Card sorting 14 thẻ.",
          completionCriteriaNote:
            "Hoàn thành khi giải đúng bài tập định lượng H = λN, khảo sát vùng trường tách tia và hoàn tất bảng so sánh Card sorting.",
        },
      },
      {
        id: "b23-safety",
        kind: "b23_safety",
        phase: "in_class",
        title:
          "Trên lớp – Tiết 2B (20 phút): Bàn che chắn 3D/2D, Tình huống biển báo & Nguyên tắc Thời gian – Khoảng cách – Che chắn",
        shortTocTitle: "Tiết 2B (20′): Biển báo & Thời gian – Khoảng cách – Che chắn",
        sgkPages: "tr. 109–110",
        minutes: 20,
        phenomenonPrompt:
          "Quan sát Bàn quang – hạt nhân 3D/2D (so sánh định tính Giấy / Nhôm / Chì và quy luật khoảng cách 1/d²), nhận diện biển cảnh báo bức xạ SGK và giải quyết các tình huống an toàn bức xạ ở mức chương trình.",
        evidencePrompt:
          "Nhận diện đúng biển cảnh báo phóng xạ (ISO 361 / ISO 21482) và trả lời kèm căn cứ cho bộ tình huống Thời gian – Khoảng cách – Che chắn.",
        activityKey: "radiation_safety",
        teacherTip:
          "Chuẩn hóa yêu cầu an toàn ở mức chương trình phổ thông: nhận diện biển báo, phân biệt chiếu xạ ngoài với nhiễm xạ trong và 3 nguyên tắc Thời gian – Khoảng cách – Che chắn; học liệu không mô tả thao tác với nguồn phóng xạ thật.",
        teacherGuide: {
          learningObjective:
            "Nhận diện đúng biển cảnh báo bức xạ ion hóa và vận dụng ba nguyên tắc cơ bản (giảm thời gian, tăng khoảng cách, che chắn phù hợp) vào các tình huống thực tiễn ở mức chương trình.",
          projectorStrategy:
            "Đặt Bàn khảo sát 3D/2D cạnh hai biển cảnh báo SGK, thảo luận nhanh các tình huống bệnh viện, phế liệu thất lạc và phân biệt chiếu xạ ngoài với nhiễm xạ trong.",
          openQuestions: [
            "Khi gặp khu vực hoặc vật kim loại lạ gắn biển cảnh báo cánh quạt ba lá, học sinh cần ứng xử như thế nào?",
            "Vì sao tia α bị tờ giấy chặn lại nhưng bụi chứa chất phát α nếu hít hoặc nuốt vào cơ thể lại rất nguy hiểm?",
          ],
          commonMisconceptions:
            "Học sinh tưởng tia α hoàn toàn vô hại trong mọi trường hợp hoặc tưởng vật chắn mỏng chặn được tia γ.",
          noVideoFallback:
            "Dùng trực tiếp Bàn khảo sát che chắn 3D PBR + Mặt cắt 2D, biển cảnh báo SGK và bộ tình huống an toàn tự chấm.",
          completionCriteriaNote:
            "Hoàn thành khi khảo sát nguyên tắc Thời gian – Khoảng cách – Che chắn và trả lời đúng các tình huống biển báo an toàn.",
        },
      },
      {
        id: "b23-carbon14",
        kind: "b23_carbon14",
        phase: "after",
        title:
          "Sau giờ học (15–20 phút): Kiểm tra, đánh giá bằng Quiz phân nhánh, Infographic 3D/2D, Ứng dụng ¹⁴₆C & Phản tư",
        shortTocTitle: "Sau giờ (15–20′): Quiz phân nhánh, Infographic & Phản tư",
        sgkPages: "tr. 108–110 · Củng cố & Vận dụng",
        minutes: 18,
        phenomenonPrompt:
          "Làm Quiz phân nhánh (tự động định tuyến học liệu bù theo lỗi), ôn tập trên Infographic 3D/2D, mở rộng ứng dụng định tuổi ¹⁴₆C trên trạm AMS 3D/2D và viết phản tư chỉ ra bằng chứng từ mô phỏng làm thay đổi cách hiểu.",
        evidencePrompt:
          "Hoàn thành Quiz phân nhánh, lưu phản tư cá nhân đối chiếu dự đoán ban đầu và xuất hồ sơ minh chứng hoàn thành 4 giai đoạn.",
        activityKey: "carbon14_dating",
        teacherTip:
          "Sau giờ học (15–20 phút theo Bảng 3): Giáo viên xem lộ trình nhánh học liệu bù học sinh đã đi qua và đọc bản phản tư nêu bằng chứng từ mô phỏng để hỗ trợ cá nhân hóa.",
        teacherGuide: {
          learningObjective:
            "Củng cố, tự đánh giá qua Quiz phân nhánh có học liệu bù; hệ thống hóa bài học bằng Infographic; mở rộng ứng dụng định tuổi ¹⁴₆C và phản tư dựa trên bằng chứng mô phỏng.",
          projectorStrategy:
            "Cung cấp phản hồi theo các nhánh học liệu bù phổ biến và tổng hợp các trích dẫn bằng chứng mô phỏng tiêu biểu từ phiếu phản tư cá nhân.",
          openQuestions: [
            "Bằng chứng/số liệu cụ thể nào từ các mô phỏng đã làm thay đổi hoặc củng cố cách hiểu ban đầu của em?",
            "Vì sao khi định tuổi mẫu hữu cơ bằng ¹⁴₆C phải so sánh trên cùng khối lượng carbon với mẫu sinh vật đang sống?",
          ],
          commonMisconceptions:
            "Học sinh nhầm phần trăm còn lại với phần trăm đã phân rã hoặc quên quy đổi cùng khối lượng carbon khi định tuổi ¹⁴₆C.",
          noVideoFallback:
            "Tích hợp trọn vẹn Quiz phân nhánh, Infographic 3D/2D + Tờ tóm tắt 1 trang in PDF, Trạm AMS ¹⁴C 3D/2D và công cụ xuất tệp minh chứng.",
          completionCriteriaNote:
            "Hoàn thành khi đi hết lộ trình Quiz phân nhánh, nộp bài vận dụng/phản tư cá nhân và lưu hồ sơ hoàn thành.",
        },
      },
    ],
  },
  {
    code: "B24",
    number: 24,
    title: "Công nghiệp hạt nhân",
    sgkPages: "SGK tr. 114–118",
    guidingQuestion:
      "Năng lượng phân hạch trong lò phản ứng đi qua những vòng truyền nào để phát điện và đồng vị phóng xạ phục vụ y học, nông nghiệp ra sao?",
    hubHighlight:
      "Tổ hợp nhà máy điện hạt nhân lò nước áp lực PWR 3D cắt bổ & bảng SCADA, máy chụp cắt lớp PET-CT / SPECT 3D và buồng chiếu xạ công nghiệp ⁶⁰Co.",
    lessonGoals: {
      knowledge:
        "Trình bày được nguyên tắc hoạt động và 3 vòng tuần hoàn cách ly của nhà máy điện hạt nhân lò nước áp lực (PWR), vai trò thanh điều khiển hấp thụ neutron giữ k = 1, ứng dụng đồng vị phóng xạ trong chẩn đoán hình ảnh PET/SPECT, xạ trị và chiếu xạ nông sản – khử trùng y tế (SGK tr. 114–118).",
      competence:
        "Khóa dự đoán trước giờ học về cách ly vòng sơ cấp; điều khiển thanh hấp thụ B₄C và nút dừng khẩn cấp SCRAM trên bảng SCADA lò PWR 3D; khảo sát trùng phùng cặp γ 511 keV ngược chiều 180° trên vòng đầu dò PET-CT và kiểm chứng 0 Bq dư ở cửa ra buồng chiếu xạ ⁶⁰Co.",
      quality:
        "Nhận thức khách quan, khoa học về an toàn điện hạt nhân chiều sâu và phân biệt rõ thực phẩm được chiếu xạ tia γ với sự nhiễm bẩn chất phóng xạ.",
    },
    sections: [
      {
        id: "b24-energy-chain",
        kind: "b24_energy_chain",
        phase: "before",
        title: "Tổ hợp nhà máy điện hạt nhân PWR 3D: Ba vòng tuần hoàn và khóa dự đoán",
        shortTocTitle: "Nhà máy PWR 3D & 3 vòng nhiệt",
        sgkPages: "tr. 114–115",
        minutes: 12,
        phenomenonPrompt:
          "Quan sát mô hình cắt bổ Tổ hợp nhà máy điện hạt nhân PWR 3D từ thùng áp lực lò phản ứng (vòng 1 ~15,5 MPa), bình sinh hơi ống chữ U (vòng 2 quay tua-bin – máy phát) đến bình ngưng & tháp giải nhiệt (vòng 3).",
        evidencePrompt:
          "Khóa dự đoán ban đầu kèm lí do vì sao vòng nước sơ cấp qua tâm lò bắt buộc phải tách kín với vòng hơi chạy tua-bin và hoàn thành câu tự kiểm tra Pha 1.",
        activityKey: "nuclear_power_energy_flow",
        teacherTip:
          "Giao trước giờ học (12 phút): học sinh bật mặt cắt nhà lò PWR 3D để lần theo 3 vòng lưu chất tách biệt và khóa dự đoán trước khi lên lớp.",
      },
      {
        id: "b24-reactor-control",
        kind: "b24_reactor_control",
        phase: "in_class",
        title: "Bảng điều khiển vận hành SCADA lò PWR: Thanh điều khiển B₄C và dừng khẩn cấp SCRAM",
        shortTocTitle: "Điều khiển lò PWR & SCRAM",
        sgkPages: "tr. 115–116",
        minutes: 15,
        phenomenonPrompt:
          "Điều chỉnh độ sâu thanh điều khiển B₄C (0–100%), lưu lượng bơm làm mát và thử nút dừng lò khẩn cấp SCRAM trên bảng vận hành SCADA của lò PWR 3D.",
        evidencePrompt:
          "Giữ hệ số nhân hiệu dụng k = 1 khi thay đổi phụ tải điện và giải thích diễn biến thông lượng neutron, nhiệt độ tâm lò khi kích hoạt SCRAM.",
        activityKey: "reactor_control_concept",
        teacherTip:
          "Cho học sinh thử tình huống phụ tải tăng/giảm và bấm SCRAM để thấy cơ cấu thanh điều khiển sập hoàn toàn trong 2 giây.",
      },
      {
        id: "b24-medicine",
        kind: "b24_medicine",
        phase: "in_class",
        title: "Hệ thống chụp cắt lớp PET-CT, Gamma Camera SPECT 3D và xạ trị nhắm đích",
        shortTocTitle: "Máy chụp PET-CT & SPECT 3D",
        sgkPages: "tr. 116–117",
        minutes: 14,
        phenomenonPrompt:
          "Đưa giường phantom giải phẫu đánh dấu ¹⁸F-FDG / ⁹⁹ᵐTc / ¹³¹I vào vòng 28 module tinh thể LYSO của máy PET-CT 3D, quan sát cặp photon γ 511 keV bay ngược chiều 180° (vạch LOR) dựng ảnh cắt lớp và đối chiếu chế độ SPECT / xạ trị.",
        evidencePrompt:
          "Giải thích vì sao dược chất chẩn đoán cần chu kì bán rã ngắn và phát tia γ xuyên thoát khỏi cơ thể, còn xạ trị tuyến giáp dùng tia β⁻ tầm ngắn của ¹³¹I.",
        activityKey: "nuclear_medicine",
        teacherTip:
          "Bật mặt cắt vòng đầu dò LYSO để học sinh thấy rõ cửa sổ trùng phùng Δt < 5 ns xác định đường LOR mà không cần ống chuẩn trực chì.",
      },
      {
        id: "b24-bio-food",
        kind: "b24_bio_food",
        phase: "in_class",
        title: "Buồng chiếu xạ công nghiệp ⁶⁰Co 3D: Khử trùng y tế và bảo quản nông sản",
        shortTocTitle: "Buồng chiếu xạ ⁶⁰Co 3D",
        sgkPages: "tr. 117–118",
        minutes: 12,
        phenomenonPrompt:
          "Đóng cửa liên động an toàn (Interlock) để nâng khung nguồn ⁶⁰Co từ bể nước khử ion phát sáng xanh Cherenkov lên chiếu xạ băng tải thanh long, hạt giống và dụng cụ y tế; theo dõi nhãn liều kế kGy và đầu dò GM ở cửa ra.",
        evidencePrompt:
          "Kiểm chứng chỉ số 0 Bq dư trên đầu dò GM cửa ra và phân biệt chiếu xạ bằng tia γ với sự nhiễm bẩn chất phóng xạ.",
        activityKey: "radiation_applications",
        teacherTip:
          "Mở thử khóa liên động Interlock để học sinh thấy khung nguồn ⁶⁰Co tự động hạ chìm ngay xuống bể nước che chắn sinh học.",
      },
      {
        id: "b24-after-transfer",
        kind: "b24_after_transfer",
        phase: "after",
        title: "Kiểm tra, đánh giá: Lựa chọn giải pháp bức xạ an toàn trong thực tiễn",
        shortTocTitle: "Kiểm tra, đánh giá",
        sgkPages: "tr. 118 · Vận dụng",
        minutes: 12,
        phenomenonPrompt:
          "Đánh giá ba hồ sơ ứng dụng thực tế (kiểm tra khuyết tật mối hàn công nghiệp, chẩn đoán tuyến giáp, bảo quản nông sản xuất khẩu) và đối chiếu dự đoán Pha 1.",
        evidencePrompt:
          "Chọn đúng giải pháp đồng vị – loại bức xạ cho từng hồ sơ và lưu kết quả vận dụng.",
        teacherTip:
          "Tổng hợp kiến thức liên bài B23–B24 để đánh giá năng lực vận dụng.",
      },
    ],
  },
  {
    code: "B25",
    number: 25,
    title: "Bài tập về vật lí hạt nhân",
    sgkPages: "SGK tr. 119–122",
    guidingQuestion:
      "Từ hiện tượng tĩnh điện kế phóng điện, trạm đo Bảng 25.1 và phổ kế đa kênh MCA, ta xác định chu kì bán rã và giải bài toán hạt nhân thế nào?",
    hubHighlight:
      "Tĩnh điện kế lá vàng 3D (Hình 25.1), trạm sinh đồng vị ¹³⁷ᵐBa + Scaler-Timer xử lí Bảng 25.1 và trạm phổ kế năng lượng đa kênh MCA.",
    lessonGoals: {
      knowledge:
        "Giải thích được hiện tượng tĩnh điện kế lá vàng mất điện tích do tác dụng ion hóa không khí của tia phóng xạ (Hình 25.1); xác định được chu kì bán rã thực nghiệm từ Bảng 25.1 và vận dụng thành thạo bảo toàn A, Z, độ hụt khối, năng lượng phản ứng và định luật phóng xạ (SGK tr. 119–122).",
      competence:
        "Khóa dự đoán trước giờ học và thao tác trên Tĩnh điện kế lá vàng 3D (nạp điện, mở nguồn α/β/γ, chèn tờ giấy, kéo xa quá tầm bay α); đo phông nền, dựng đồ thị H(t) & ln H(t) tìm T ≈ 39,5 s trên trạm Scaler-Timer Bảng 25.1; đọc đỉnh động năng hạt trên phổ kế MCA để giải toán phản ứng.",
      quality:
        "Rèn tư duy thực nghiệm định lượng, chú trọng sai số thống kê và kiểm tra thứ nguyên đơn vị (amu, MeV, Bq, s) trong mọi phép tính.",
    },
    sections: [
      {
        id: "b25-electroscope",
        kind: "b25_electroscope",
        phase: "before",
        title: "Thí nghiệm tĩnh điện kế lá vàng 3D khảo sát tác dụng ion hóa của tia phóng xạ",
        shortTocTitle: "Tĩnh điện kế lá vàng 3D",
        sgkPages: "tr. 119 · Hình 25.1",
        minutes: 10,
        phenomenonPrompt:
          "Nạp điện cho tĩnh điện kế lá vàng 3D (góc xòe φ), mở màn chắn nguồn ²⁴¹Am (α) đặt gần núm cực đồng để quan sát đám mây ion không khí làm lá vàng cụp nhanh, rồi thử chèn 1 tờ giấy mỏng hoặc kéo nguồn ra xa > 5,5 cm.",
        evidencePrompt:
          "Khóa dự đoán ban đầu kèm lí do, thực nghiệm chèn giấy / đổi khoảng cách trên tĩnh điện kế 3D và hoàn thành câu kiểm tra Pha 1.",
        teacherTip:
          "Mở đầu tiết bài tập – thực hành bằng hiện tượng thực nghiệm trực quan Hình 25.1 SGK tr. 119.",
      },
      {
        id: "b25-table-25-1",
        kind: "b25_table_25_1",
        phase: "in_class",
        title: "Trạm thực hành bộ sinh đồng vị ¹³⁷ᵐBa, Scaler-Timer & xử lí Bảng 25.1",
        shortTocTitle: "Trạm Scaler-Timer & Bảng 25.1",
        sgkPages: "tr. 121 · Bảng 25.1",
        minutes: 20,
        phenomenonPrompt:
          "Đặt chén mẫu chuẩn dưới ống đếm GM trong tháp chì giảm phông, kết nối máy đếm xung Scaler-Timer và màn hình Data Logger vẽ trực tiếp H(t) và ln H(t) cho 8 mốc đo của Bảng 25.1 (từ t = 0 s, H₀ = 151 Bq đến t = 360 s, H = 9 Bq).",
        evidencePrompt:
          "Xác định mức H₀/2 = 75,5 Bq nằm giữa hai mốc 30 s – 60 s trên Bảng 25.1, tìm chu kì bán rã thực nghiệm T ≈ 39,5 s và phân tích sai số thống kê.",
        activityKey: "nuclear_physics_practice_lab",
        teacherTip:
          "Cho học sinh đối chiếu đồ thị H(t) cong hàm mũ với đồ thị tuyến tính hóa ln H(t) trên màn hình Data Logger.",
      },
      {
        id: "b25-equations-energy",
        kind: "b25_equations_energy",
        phase: "in_class",
        title: "Trạm phân tích phổ năng lượng hạt nhân đa kênh MCA gắn với giải toán phản ứng",
        shortTocTitle: "Phổ kế MCA & giải toán phản ứng",
        sgkPages: "tr. 119–120",
        minutes: 15,
        phenomenonPrompt:
          "Đo phổ vạch động năng hạt phát ra (α, β, γ) và hạt nhân con giật lùi bằng đầu dò bán dẫn Silicon PIPS / HPGe nối máy phân tích biên độ đa kênh MCA, kết hợp cân bằng phương trình A/Z và tính năng lượng Q = Δm·931,5 MeV.",
        evidencePrompt:
          "Đọc năng lượng đỉnh phổ trên con trỏ MCA, cân bằng đúng phương trình hạt nhân và kiểm chứng định luật bảo toàn động lượng – năng lượng toàn phần.",
        teacherTip:
          "Cho học sinh di chuyển con trỏ kênh ROI trên màn hình MCA để đọc trực tiếp K_α và động năng giật lùi hạt nhân con K_Y.",
      },
      {
        id: "b25-after-transfer",
        kind: "b25_after_transfer",
        phase: "after",
        title: "Kiểm tra, đánh giá: Bài toán tổng hợp dược chất phóng xạ y học và định tuổi",
        shortTocTitle: "Kiểm tra, đánh giá",
        sgkPages: "tr. 121–122",
        minutes: 15,
        phenomenonPrompt:
          "Giải quyết bài toán thực tiễn: tính thời gian giảm hoạt độ dược chất ¹³¹₅₃I và tỉ lệ hoạt độ chuẩn bị ban đầu cho hai ca chụp PET ¹⁸₉F-FDG cách nhau 60 phút.",
        evidencePrompt:
          "Trình bày lời giải đúng đơn vị, đối chiếu dự đoán gốc ở Pha 1 và lưu kết quả tự đánh giá.",
        teacherTip:
          "Tổng kết toàn Chương IV trước kiểm tra định kì; nhấn mạnh ca tiêm muộn hơn phải chuẩn bị hoạt độ ban đầu lớn hơn theo hệ số 2^(Δt/T).",
      },
    ],
  },
] as const;

export function getChapter4Lesson(code?: string): Chapter4LessonSpec {
  const normalized = (code ?? "B21").trim().toUpperCase();
  return (
    CHAPTER4_LESSONS.find((lesson) => lesson.code === normalized) ??
    CHAPTER4_LESSONS[0]
  );
}

/* ==========================================================================
   CHẾ ĐỘ GIÁO VIÊN: BẢN RIÊNG CỦA LỚP & ĐỒNG BỘ SANG KẾ HOẠCH DẠY HỌC
   ========================================================================== */

export interface TeacherSectionOverride {
  readonly id: string;
  readonly title: string;
  readonly phase: LessonStudyPhase;
  readonly phenomenonPrompt: string;
  readonly evidencePrompt: string;
  readonly teacherTip: string;
  readonly flowVideoUrl?: string;
  readonly hidden?: boolean;
}

export interface TeacherLessonDraft {
  readonly version: 1;
  readonly lessonCode: NuclearPhysicsLessonCode;
  readonly customTitle: string;
  readonly classNameNote: string;
  readonly guidingQuestion: string;
  readonly sections: readonly TeacherSectionOverride[];
  readonly updatedAt: string;
}

export const TEACHER_CUSTOM_DRAFT_PREFIX = "physics-chapter4-teacher-draft-v1:";
export const TEACHING_PLAN_LOCAL_KEY = "physics-teaching-plans-v1:local";

export function createDraftFromSample(lesson: Chapter4LessonSpec): TeacherLessonDraft {
  return {
    version: 1,
    lessonCode: lesson.code,
    customTitle: `${lesson.title} (Bản soạn của lớp)`,
    classNameNote: "Lớp 12 Vật lí — tổ chức theo 3 pha (trước, trong và sau giờ học)",
    guidingQuestion: lesson.guidingQuestion,
    sections: lesson.sections.map((sec) => ({
      id: sec.id,
      title: sec.title,
      phase: sec.phase,
      phenomenonPrompt: sec.phenomenonPrompt,
      evidencePrompt: sec.evidencePrompt,
      teacherTip: sec.teacherTip,
      flowVideoUrl: sec.flowVideoUrl ?? "",
      hidden: false,
    })),
    updatedAt: new Date().toISOString(),
  };
}

export function resolveLessonWithDraft(
  sample: Chapter4LessonSpec,
  draft: TeacherLessonDraft | null,
  useCustomDraft: boolean
): {
  readonly title: string;
  readonly guidingQuestion: string;
  readonly classNameNote?: string;
  readonly isCustom: boolean;
  readonly sections: readonly Chapter4SectionSpec[];
} {
  if (!useCustomDraft || !draft || draft.lessonCode !== sample.code) {
    return {
      title: sample.title,
      guidingQuestion: sample.guidingQuestion,
      isCustom: false,
      sections: sample.sections,
    };
  }

  const overrideMap = new Map(draft.sections.map((item) => [item.id, item]));
  const mergedSections: Chapter4SectionSpec[] = [];

  for (const base of sample.sections) {
    const ov = overrideMap.get(base.id);
    if (ov?.hidden) continue;
    mergedSections.push({
      ...base,
      title: ov?.title.trim() ? ov.title.trim() : base.title,
      phase: ov?.phase ?? base.phase,
      phenomenonPrompt: ov?.phenomenonPrompt.trim()
        ? ov.phenomenonPrompt.trim()
        : base.phenomenonPrompt,
      evidencePrompt: ov?.evidencePrompt.trim()
        ? ov.evidencePrompt.trim()
        : base.evidencePrompt,
      teacherTip: ov?.teacherTip.trim() ? ov.teacherTip.trim() : base.teacherTip,
      flowVideoUrl: ov?.flowVideoUrl?.trim() || undefined,
    });
  }

  return {
    title: draft.customTitle.trim() || sample.title,
    guidingQuestion: draft.guidingQuestion.trim() || sample.guidingQuestion,
    classNameNote: draft.classNameNote.trim() || undefined,
    isCustom: true,
    sections: mergedSections.length > 0 ? mergedSections : sample.sections,
  };
}

export function isVerifiedVideoUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/videos/")) return trimmed.endsWith(".mp4") || trimmed.endsWith(".webm");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function customPlanIdForLesson(code: NuclearPhysicsLessonCode): string {
  return `custom-lesson-plan-${code.toLowerCase()}`;
}

/**
 * Chuyển bản nháp bài dạy trên Trang bài học thành đối tượng TeachingPlan hợp lệ
 * (đạt validateTeachingPlan) để xuất hiện trực tiếp trong /hoc-lieu/soan-ke-hoach.
 */
export function convertLessonDraftToTeachingPlan(
  sample: Chapter4LessonSpec,
  draft: TeacherLessonDraft
): TeachingPlan {
  const overrideMap = new Map(draft.sections.map((s) => [s.id, s]));
  const activities: PlanActivity[] = [];

  for (const base of sample.sections) {
    const ov = overrideMap.get(base.id);
    if (ov?.hidden) continue;
    const phaseMeta = getPhaseMeta(ov?.phase ?? base.phase);
    const title = (ov?.title.trim() || base.title).slice(0, 190);
    const phenomenon = (ov?.phenomenonPrompt.trim() || base.phenomenonPrompt).slice(0, 1800);
    const evidence = (ov?.evidencePrompt.trim() || base.evidencePrompt).slice(0, 1800);
    const tip = (ov?.teacherTip.trim() || base.teacherTip).slice(0, 1800);
    const flowUrl = ov?.flowVideoUrl?.trim();

    const resources: PlanActivity["resources"] = [];
    if (base.activityKey) {
      const resourceUrl = /^[a-z_]+$/.test(base.activityKey)
        ? `activity:${base.activityKey}`
        : `/hoc-lieu/truc-quan?bai=${sample.code}&muc=${base.id}`;
      resources.push({
        id: `sim-${base.id}`,
        title: `Mô phỏng: ${base.shortTocTitle}`.slice(0, 190),
        url: resourceUrl,
        type: "simulation",
      });
    } else {
      resources.push({
        id: `doc-${base.id}`,
        title: `Học liệu ${sample.code}: ${base.shortTocTitle}`.slice(0, 190),
        url: `/learning/${sample.code}-worksheet.pdf`,
        type: "document",
      });
    }

    if (flowUrl && isVerifiedVideoUrl(flowUrl)) {
      resources.push({
        id: `flow-${base.id}`,
        title: `Video Flow: ${base.shortTocTitle}`.slice(0, 190),
        url: flowUrl,
        type: "animation",
      });
    }

    activities.push({
      id: `${sample.code.toLowerCase()}-${base.id}`,
      phase: phaseMeta.planPhase,
      title,
      minutes: base.minutes,
      objective: phenomenon,
      instructions: `Khám phá: ${phenomenon}`,
      teacherActions: tip,
      studentActions: `Thực hiện hoạt động và ghi lại bằng chứng: ${evidence}`,
      product: evidence,
      evaluation: "Đối chiếu bằng chứng học sinh ghi nhận với tiêu chí vật lí của mục học.",
      support: `SGK Vật lí 12 (${base.sgkPages})`,
      resources,
      activityType:
        phaseMeta.id === "before"
          ? "opening"
          : phaseMeta.id === "after"
            ? "application"
            : "knowledge",
    });
  }

  return {
    version: 1,
    id: customPlanIdForLesson(sample.code),
    title: (draft.customTitle.trim() || `${sample.code} · ${sample.title} (Bản của tôi)`).slice(
      0,
      190
    ),
    lessonCode: sample.code,
    classContext: (
      draft.classNameNote.trim() ||
      `Bài ${sample.number}: ${sample.title} (${sample.sgkPages})`
    ).slice(0, 950),
    goals: `Câu hỏi trung tâm: ${draft.guidingQuestion.trim() || sample.guidingQuestion}`.slice(
      0,
      5000
    ),
    preparation:
      "Đồng bộ trực tiếp từ chế độ Soạn bản riêng trên Trang bài học (/hoc-lieu/truc-quan). Giáo viên kiểm tra thiết bị trình chiếu và phiếu ghi bằng chứng.",
    reflection:
      "Rà soát các câu hỏi dự đoán trước giờ học của học sinh để điều chỉnh thời lượng thảo luận trên lớp.",
    activities,
    updatedAt: draft.updatedAt,
    flippedForm: "standard",
  };
}

export function loadTeacherLessonDraft(code: NuclearPhysicsLessonCode): TeacherLessonDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${TEACHER_CUSTOM_DRAFT_PREFIX}${code}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TeacherLessonDraft;
    if (parsed?.version !== 1 || parsed.lessonCode !== code || !Array.isArray(parsed.sections)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveTeacherLessonDraftAndSyncPlan(
  sample: Chapter4LessonSpec,
  draft: TeacherLessonDraft
): { readonly syncedPlan?: TeachingPlan; readonly error?: string } {
  const nextDraft: TeacherLessonDraft = {
    ...draft,
    updatedAt: new Date().toISOString(),
  };
  const candidatePlan = convertLessonDraftToTeachingPlan(sample, nextDraft);
  const checked = validateTeachingPlan(candidatePlan);
  if (!checked.plan) {
    return { error: checked.error ?? "Kế hoạch đồng bộ không hợp lệ." };
  }

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        `${TEACHER_CUSTOM_DRAFT_PREFIX}${sample.code}`,
        JSON.stringify(nextDraft)
      );

      const existingRaw = window.localStorage.getItem(TEACHING_PLAN_LOCAL_KEY);
      const existingList: TeachingPlan[] = [];
      if (existingRaw) {
        const parsed: unknown = JSON.parse(existingRaw);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            const v = validateTeachingPlan(item);
            if (v.plan && v.plan.id !== checked.plan.id) {
              existingList.push(v.plan);
            }
          }
        }
      }
      const merged = [checked.plan, ...existingList].slice(0, 30);
      window.localStorage.setItem(TEACHING_PLAN_LOCAL_KEY, JSON.stringify(merged));
      window.dispatchEvent(new Event("physics-plans-changed"));
      window.dispatchEvent(new Event("chapter4-storage-changed"));
    } catch {
      return { error: "Trình duyệt chưa lưu được vào bộ nhớ cục bộ." };
    }
  }

  return { syncedPlan: checked.plan };
}

/* ==========================================================================
   LƯU BẰNG CHỨNG & DỰ ĐOÁN CỦA HỌC SINH THEO TỪNG BÀI HỌC (LIÊN THÔNG PHA 1→2→3)
   ========================================================================== */

export type B21ApparatusPartCode = "R" | "D" | "S" | "M";
export type B22TrackPartCode = "1" | "2" | "3" | "4";

export interface PreClassWorkData {
  readonly apparatusRoles?: Readonly<Partial<Record<B21ApparatusPartCode, string>>>;
  readonly selfCheckChoice?: string;
  readonly bringToClassQuestion?: string;
  readonly b22TrackRoles?: Readonly<Partial<Record<B22TrackPartCode, string>>>;
  readonly b22AzChecked?: boolean;
  readonly b23Count5to10?: string;
  readonly b23Count15to20?: string;
  readonly b23GeigerTwoRunsDone?: boolean;
  readonly [key: string]: unknown;
}

export interface StructureSizeWorkData {
  readonly selectedElement?: string;
  readonly inspectedElements?: readonly string[];
  readonly atomicRadiusInput?: string;
  readonly atomicUnitChoice?: string;
  readonly nuclearRadiusInput?: string;
  readonly nuclearUnitChoice?: string;
  readonly scaleExplanation?: string;
  readonly checked?: boolean;
}

export interface SymbolIsotopeWorkData {
  readonly h1NeutronInput?: string;
  readonly h2NeutronInput?: string;
  readonly h3NeutronInput?: string;
  readonly targetNeutronInput?: string;
  readonly densityChoice?: string;
  readonly checked?: boolean;
}

export interface AfterClassWorkData {
  readonly alZ?: string;
  readonly alN?: string;
  readonly alRadiusFm?: string;
  readonly alChoice?: string;
  readonly predictionReflection?: string;
  readonly checked?: boolean;
  readonly submittedAt?: string;
  readonly b22NeutronCount?: string;
  readonly b22AfterChoice?: string;
  readonly b22ReasonNote?: string;
  readonly b22Checked?: boolean;
  readonly b22SubmittedAt?: string;
  readonly b23C14AgeYears?: string;
  readonly b23C14AssumptionChoice?: string;
  readonly b23SafetyActionChoice?: string;
  readonly b23ReflectionNote?: string;
  readonly b23AfterChecked?: boolean;
  readonly b23SubmittedAt?: string;
  readonly b23C14LabDone?: boolean;
}

export interface StudentLessonNotebook {
  /** Dự đoán hiện hành ghi ở pha Trước giờ học */
  readonly preClassPredictionChoice?: string;
  readonly preClassPredictionReason?: string;
  /** Dự đoán chốt lần đầu tiên — khóa giữ nguyên kể cả khi đoán sai để đối chiếu ở Pha 2 & Pha 3 */
  readonly initialPredictionChoice?: string;
  readonly initialPredictionReason?: string;
  /** Kết quả nhận diện R-D-S-M, câu tự kiểm tra và câu hỏi mang vào lớp ở Pha 1 */
  readonly preClassWork?: PreClassWorkData;
  /** Kết quả đọc đủ 8 dòng Bảng 21.1 đúng đơn vị & giải thích tỉ lệ phóng đại */
  readonly structureSizeWork?: StructureSizeWorkData;
  /** Kết quả khảo sát ba đồng vị ¹H, ²H, ³H bằng N = A − Z */
  readonly symbolIsotopeWork?: SymbolIsotopeWorkData;
  /** Kết quả nhiệm vụ vận dụng Pha 3 với lá nhôm ²⁷₁₃Al */
  readonly afterClassWork?: AfterClassWorkData;
  /** Ghi chú bằng chứng của từng mục theo section.id */
  readonly sectionNotes: Readonly<Record<string, string>>;
  /** Mục đã hoàn thành thực chất */
  readonly completedSectionIds: readonly string[];
}

export const STUDENT_NOTEBOOK_PREFIX = "physics-chapter4-notebook-v1:";

export const EMPTY_STUDENT_NOTEBOOK: StudentLessonNotebook = {
  sectionNotes: {},
  completedSectionIds: [],
};

/**
 * Ghi nhận dự đoán Pha 1 và KHÓA vĩnh viễn lần chốt đầu tiên vào
 * `initialPredictionChoice` / `initialPredictionReason` kể cả khi học sinh cập nhật ghi chú sau đó.
 */
export function recordPreClassPrediction(
  current: StudentLessonNotebook,
  choice: string,
  reason: string
): StudentLessonNotebook {
  const trimmedChoice = choice.trim();
  const trimmedReason = reason.trim();
  const hasLockedInitial = Boolean(current.initialPredictionChoice?.trim());

  return {
    ...current,
    preClassPredictionChoice: trimmedChoice,
    preClassPredictionReason: trimmedReason,
    initialPredictionChoice: hasLockedInitial
      ? current.initialPredictionChoice
      : trimmedChoice || undefined,
    initialPredictionReason: hasLockedInitial
      ? current.initialPredictionReason
      : trimmedReason || undefined,
  };
}

function asCleanObject<T extends object>(val: unknown): T | undefined {
  if (!val || typeof val !== "object" || Array.isArray(val)) return undefined;
  return val as T;
}

export function loadStudentNotebook(code: NuclearPhysicsLessonCode): StudentLessonNotebook {
  if (typeof window === "undefined") return EMPTY_STUDENT_NOTEBOOK;
  try {
    const raw = window.localStorage.getItem(`${STUDENT_NOTEBOOK_PREFIX}${code}`);
    if (!raw) return EMPTY_STUDENT_NOTEBOOK;
    const parsed = JSON.parse(raw) as Partial<StudentLessonNotebook>;
    const preChoice =
      typeof parsed.preClassPredictionChoice === "string"
        ? parsed.preClassPredictionChoice
        : undefined;
    const preReason =
      typeof parsed.preClassPredictionReason === "string"
        ? parsed.preClassPredictionReason
        : undefined;
    const initChoice =
      typeof parsed.initialPredictionChoice === "string" && parsed.initialPredictionChoice
        ? parsed.initialPredictionChoice
        : preChoice;
    const initReason =
      typeof parsed.initialPredictionReason === "string"
        ? parsed.initialPredictionReason
        : preReason;

    return {
      preClassPredictionChoice: preChoice,
      preClassPredictionReason: preReason,
      initialPredictionChoice: initChoice,
      initialPredictionReason: initReason,
      preClassWork: asCleanObject<PreClassWorkData>(parsed.preClassWork),
      structureSizeWork: asCleanObject<StructureSizeWorkData>(parsed.structureSizeWork),
      symbolIsotopeWork: asCleanObject<SymbolIsotopeWorkData>(parsed.symbolIsotopeWork),
      afterClassWork: asCleanObject<AfterClassWorkData>(parsed.afterClassWork),
      sectionNotes:
        parsed.sectionNotes && typeof parsed.sectionNotes === "object"
          ? (parsed.sectionNotes as Record<string, string>)
          : {},
      completedSectionIds: Array.isArray(parsed.completedSectionIds)
        ? parsed.completedSectionIds.filter((x): x is string => typeof x === "string")
        : [],
    };
  } catch {
    return EMPTY_STUDENT_NOTEBOOK;
  }
}

export function saveStudentNotebook(
  code: NuclearPhysicsLessonCode,
  notebook: StudentLessonNotebook
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${STUDENT_NOTEBOOK_PREFIX}${code}`,
      JSON.stringify(notebook)
    );
    window.dispatchEvent(new Event("chapter4-storage-changed"));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
