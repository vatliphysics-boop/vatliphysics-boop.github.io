/* eslint-disable @next/next/no-img-element -- Scientific apparatus screenshot & inline SVG diagrams */
import Link from "next/link";
import { CHAPTER4_LESSONS, type Chapter4LessonSpec } from "@/lib/chapter4-lessons";
import { SGK_TABLE_25_1 } from "@/lib/sgk-b25-decay";
import {
  V3_APPARATUS_STATION_CATALOG,
  buildStationStudioUrl,
} from "@/simulations-v3/core/ApparatusRegistry";
import styles from "./NuclearLabManual.module.css";

function LessonCardVisual({ lesson }: { readonly lesson: Chapter4LessonSpec }) {
  switch (lesson.code) {
    case "B21":
      return (
        <div className={`${styles.lessonCardMedia} ${styles.lessonCardMediaDark}`}>
          <img
            src="/illustrations/rutherford-v3-apparatus.png"
            alt="Bộ thiết bị thí nghiệm tán xạ hạt alpha Rutherford V3 gồm nguồn phát alpha, lá vàng mỏng ở tâm và màn huỳnh quang ZnS"
            width={640}
            height={320}
            className={styles.lessonCardImg}
          />
          <div className={styles.lessonCardMediaCaption}>
            Rutherford V3: Nguồn α → Lá vàng mỏng → Đốm sáng màn ZnS
          </div>
        </div>
      );

    case "B22":
      return (
        <div className={`${styles.lessonCardMedia} ${styles.lessonCardMediaDark}`}>
          <svg
            viewBox="0 0 360 140"
            width="360"
            height="140"
            role="img"
            aria-label="Vết phân nhánh buồng sương Blackett và đường cong năng lượng liên kết riêng"
            style={{ width: "100%", height: "100%", display: "block" }}
          >
            {/* Vết buồng sương Blackett bên trái */}
            <rect x="0" y="0" width="176" height="140" fill="#0b1220" />
            <line x1="18" y1="116" x2="88" y2="74" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="18" y1="96" x2="72" y2="64" stroke="#334155" strokeWidth="1.4" />
            <line x1="22" y1="128" x2="78" y2="94" stroke="#334155" strokeWidth="1.4" />
            <circle cx="88" cy="74" r="4" fill="#facc15" />
            {/* Hai nhánh sau va chạm: proton mảnh dài + O-17 dày ngắn */}
            <line x1="88" y1="74" x2="162" y2="24" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="88" y1="74" x2="124" y2="92" stroke="#fb7185" strokeWidth="4" strokeLinecap="round" />
            <text x="14" y="20" fill="#e2e8f0" fontSize="10.5" fontWeight="600">
              Vết phân nhánh Blackett
            </text>
            <text x="152" y="42" fill="#fde047" fontSize="10" fontWeight="700">
              p
            </text>
            <text x="128" y="98" fill="#fda4af" fontSize="10">
              ¹⁷O
            </text>

            {/* Đồ thị W_lk / A bên phải */}
            <rect x="178" y="0" width="182" height="140" fill="#121b2e" />
            <line x1="196" y1="112" x2="346" y2="112" stroke="#64748b" strokeWidth="1.2" />
            <line x1="196" y1="112" x2="196" y2="22" stroke="#64748b" strokeWidth="1.2" />
            <path
              d="M 200 104 Q 214 42 238 34 Q 268 30 342 46"
              fill="none"
              stroke="#60a5fa"
              strokeWidth="2.5"
            />
            <circle cx="238" cy="34" r="3.8" fill="#4ade80" />
            <text x="247" y="37" fill="#86efac" fontSize="10" fontWeight="700">
              ⁵⁶Fe (8,8 MeV)
            </text>
            <text x="196" y="16" fill="#cbd5e1" fontSize="10" fontWeight="600">
              Đồ thị Wₗₖ/A (MeV/nucleon)
            </text>
          </svg>
        </div>
      );

    case "B23":
      return (
        <div className={`${styles.lessonCardMedia} ${styles.lessonCardMediaDark}`}>
          <svg
            viewBox="0 0 360 140"
            width="360"
            height="140"
            role="img"
            aria-label="Độ đâm xuyên của tia alpha, beta, gamma qua giấy, nhôm và chì"
            style={{ width: "100%", height: "100%", display: "block" }}
          >
            <rect x="0" y="0" width="360" height="140" fill="#0b1220" />
            {/* Vật chắn: Giấy, Nhôm, Chì */}
            <rect x="132" y="18" width="8" height="104" fill="#e2e8f0" />
            <rect x="212" y="18" width="14" height="104" fill="#94a3b8" />
            <rect x="294" y="18" width="28" height="104" fill="#475569" />
            <text x="122" y="134" fill="#cbd5e1" fontSize="10">Giấy</text>
            <text x="205" y="134" fill="#cbd5e1" fontSize="10">Nhôm</text>
            <text x="299" y="134" fill="#cbd5e1" fontSize="10">Chì</text>

            {/* Tia alpha */}
            <line x1="36" y1="40" x2="131" y2="40" stroke="#fb7185" strokeWidth="3.5" />
            <circle cx="131" cy="40" r="3.5" fill="#fb7185" />
            <text x="14" y="44" fill="#fda4af" fontSize="11" fontWeight="700">α</text>

            {/* Tia beta */}
            <line x1="36" y1="70" x2="211" y2="70" stroke="#38bdf8" strokeWidth="2.2" />
            <circle cx="211" cy="70" r="3" fill="#38bdf8" />
            <text x="14" y="74" fill="#7dd3fc" fontSize="11" fontWeight="700">β</text>

            {/* Tia gamma */}
            <line x1="36" y1="100" x2="342" y2="100" stroke="#facc15" strokeWidth="2" strokeDasharray="5 3" />
            <text x="14" y="104" fill="#fde047" fontSize="11" fontWeight="700">γ</text>
          </svg>
        </div>
      );

    case "B24":
      return (
        <div className={`${styles.lessonCardMedia} ${styles.lessonCardMediaDark}`}>
          <svg
            viewBox="0 0 360 140"
            width="360"
            height="140"
            role="img"
            aria-label="Sơ đồ nhà máy điện hạt nhân lò nước áp lực PWR 3 vòng tuần hoàn và vòng đầu dò PET-CT"
            style={{ width: "100%", height: "100%", display: "block" }}
          >
            <rect x="0" y="0" width="218" height="140" fill="#0b1220" />
            {/* Vòm nhà lò PWR */}
            <path d="M 18 118 L 18 54 Q 62 14 106 54 L 106 118 Z" fill="#162238" stroke="#38bdf8" strokeWidth="1.5" />
            {/* Tâm lò & thanh điều khiển B4C */}
            <rect x="34" y="68" width="26" height="36" rx="4" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" />
            <line x1="42" y1="48" x2="42" y2="82" stroke="#94a3b8" strokeWidth="2.2" />
            <line x1="52" y1="48" x2="52" y2="82" stroke="#94a3b8" strokeWidth="2.2" />
            {/* Bình sinh hơi */}
            <rect x="74" y="58" width="22" height="46" rx="6" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.4" />
            {/* Đường hơi sang Tua-bin & Máy phát */}
            <polyline points="96,64 148,64 148,80" fill="none" stroke="#4ade80" strokeWidth="2" />
            <polygon points="134,76 164,68 164,96 134,88" fill="#0f766e" stroke="#5eead4" strokeWidth="1.3" />
            <rect x="172" y="72" width="32" height="22" rx="3" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="1.2" />
            <text x="14" y="18" fill="#e2e8f0" fontSize="10" fontWeight="600">
              Lò PWR 3 vòng &amp; SCADA
            </text>
            <text x="176" y="86" fill="#ffffff" fontSize="9.5" fontWeight="700">
              MWₑ
            </text>

            {/* Vòng đầu dò PET-CT bên phải */}
            <rect x="220" y="0" width="140" height="140" fill="#121b2e" />
            <circle cx="290" cy="76" r="38" fill="none" stroke="#38bdf8" strokeWidth="4" strokeDasharray="7 3" />
            <circle cx="290" cy="76" r="14" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
            <line x1="254" y1="62" x2="326" y2="90" stroke="#facc15" strokeWidth="1.8" strokeDasharray="3 2" />
            <circle cx="293" cy="77" r="3.5" fill="#fb7185" />
            <text x="232" y="18" fill="#cbd5e1" fontSize="10" fontWeight="600">
              PET-CT · ⁶⁰Co kGy
            </text>
            <text x="252" y="128" fill="#93c5fd" fontSize="9.5">
              2γ · 511 keV (180°)
            </text>
          </svg>
        </div>
      );

    case "B25": {
      const previewRows = SGK_TABLE_25_1.slice(0, 4);
      return (
        <div className={styles.lessonCardMedia}>
          <div className={styles.b25MiniPreview}>
            <table className={styles.b25MiniTable} aria-label="Trích Bảng 25.1 SGK trang 121">
              <thead>
                <tr>
                  <th scope="col">t (s)</th>
                  <th scope="col">H (Bq)</th>
                </tr>
              </thead>
              <tbody>
                {previewRows.map((row) => (
                  <tr key={row.t}>
                    <td>{row.t}</td>
                    <td>{row.h}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <svg
              viewBox="0 0 150 96"
              width="150"
              height="96"
              role="img"
              aria-label="Đồ thị độ phóng xạ H(t) giảm theo thời gian từ Bảng 25.1"
              style={{ width: "100%", height: "96px", display: "block" }}
            >
              <line x1="20" y1="82" x2="142" y2="82" stroke="#8d8d8d" strokeWidth="1.2" />
              <line x1="20" y1="82" x2="20" y2="10" stroke="#8d8d8d" strokeWidth="1.2" />
              {/* Đường H0/2 = 75,5 Bq */}
              <line x1="20" y1="46" x2="142" y2="46" stroke="#0f62fe" strokeWidth="1" strokeDasharray="3 3" />
              <polyline
                fill="none"
                stroke="#0f62fe"
                strokeWidth="2.2"
                points="20,14 30,42 40,56 60,67 80,71 100,75 120,77 140,78"
              />
              {[
                [20, 14],
                [30, 42],
                [40, 56],
                [60, 67],
                [80, 71],
                [100, 75],
                [120, 77],
                [140, 78],
              ].map(([cx, cy]) => (
                <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.8" fill="#161616" />
              ))}
              <text x="64" y="42" fill="#0f62fe" fontSize="9.5" fontWeight="700">
                H₀/2 = 75,5 Bq
              </text>
            </svg>
          </div>
        </div>
      );
    }
  }
}

export function Chapter4Hub() {
  return (
    <div className={styles.manualRoot} data-nuclear-manual="hub">
      <header className={styles.hubMasthead}>
        <div>
          <p className={styles.hubChapterLabel}>
            VẬT LÍ 12 · CHƯƠNG IV: VẬT LÍ HẠT NHÂN (BÀI 21 – BÀI 25)
          </p>
          <h1 className={styles.hubTitle}>Kho học liệu số &amp; Bàn thí nghiệm Vật lí hạt nhân</h1>
          <p className={styles.hubSubtitle}>
            Chọn bài học theo đúng thứ tự SGK để mở tiến trình 3 pha cho học sinh, hoặc mở chế độ soạn bài dành cho giáo viên.
          </p>
        </div>
        <div className={styles.hubActions}>
          <Link href="/hoc-lieu/soan-ke-hoach?template=B21" className={styles.cdsBtn}>
            Phần chuẩn bị của giáo viên
          </Link>
          <a href="#tra-cuu-hoc-lieu-le" className={`${styles.cdsBtn} ${styles.cdsBtnGhost}`}>
            Tra cứu tài liệu lẻ ↓
          </a>
        </div>
      </header>

      <section aria-label="Danh mục 5 bài học Chương IV theo thứ tự SGK">
        <ol className={styles.lessonLedgerGrid}>
          {CHAPTER4_LESSONS.map((lesson, idx) => {
            const isBottomRow = idx >= 3;
            return (
              <li
                key={lesson.code}
                className={`${styles.lessonLedgerItem} ${
                  isBottomRow ? styles.lessonLedgerItemWide : ""
                }`}
              >
                <article className={styles.lessonCard}>
                  <div>
                    <LessonCardVisual lesson={lesson} />
                    <div className={styles.lessonCardBody}>
                      <div className={styles.lessonMetaRow}>
                        <span className={styles.lessonCodeBadge}>
                          Bài {lesson.number} ({lesson.code})
                        </span>
                        <span>{lesson.sgkPages}</span>
                      </div>
                      <h2 className={styles.lessonCardTitle}>{lesson.title}</h2>
                      <p className={styles.lessonCardQuestion}>{lesson.guidingQuestion}</p>
                    </div>
                  </div>
                  <div className={styles.lessonCardFooter}>
                    <Link
                      href={`/hoc-lieu/truc-quan?bai=${lesson.code}`}
                      className={`${styles.cdsBtn} ${styles.cdsBtnPrimary} ${styles.cdsBtnSmall}`}
                    >
                      <span>Mở bài học</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                    <Link
                      href={`/hoc-lieu/truc-quan?bai=${lesson.code}&che-do=giao-vien`}
                      className={`${styles.cdsBtn} ${styles.cdsBtnGhost} ${styles.cdsBtnSmall}`}
                    >
                      Chế độ giáo viên
                    </Link>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      </section>

      <section
        aria-labelledby="dual-modality-suite-heading"
        data-testid="chapter4-dual-modality-suite"
        style={{
          marginTop: "8px",
          marginBottom: "24px",
          padding: "18px 20px",
          background: "#f8fafc",
          border: "1px solid #d0d7de",
          borderRadius: "4px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: "12px",
            paddingBottom: "12px",
            marginBottom: "14px",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          <div>
            <p className={styles.hubChapterLabel} style={{ marginBottom: "4px" }}>
              HỆ SINH THÁI HỌC LIỆU KÉP V3 · 36 MÔ PHỎNG TƯƠNG TÁC ĐỒNG BỘ
            </p>
            <h2
              id="dual-modality-suite-heading"
              style={{ margin: 0, fontSize: "19px", fontWeight: 700, color: "#161616" }}
            >
              18 Trạm Thiết bị Thực nghiệm 3D (PBR) &amp; 18 Sơ đồ Nguyên lí 2D (SGK &amp; Đề thi)
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: "13.5px", color: "#525252" }}>
              Mỗi trạm thí nghiệm có đầy đủ 3 chế độ xem dùng chung một bộ giải vật lí: Thiết bị 3D tách rời linh kiện, Sơ đồ nguyên lí phẳng 2D xuất ảnh PNG nét cao và Đối chiếu song song 3D + 2D.
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <Link
              href="/hoc-lieu?type=sim3d#tra-cuu-hoc-lieu-le"
              className={`${styles.cdsBtn} ${styles.cdsBtnPrimary} ${styles.cdsBtnSmall}`}
            >
              Lọc 18 Thiết bị 3D ↓
            </Link>
            <Link
              href="/hoc-lieu?type=sim2d#tra-cuu-hoc-lieu-le"
              className={`${styles.cdsBtn} ${styles.cdsBtnSmall}`}
            >
              Lọc 18 Sơ đồ 2D ↓
            </Link>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))",
            gap: "10px",
          }}
        >
          {V3_APPARATUS_STATION_CATALOG.map((station, index) => (
            <div
              key={station.stationId}
              data-testid={`hub-station-card-${station.stationId}`}
              style={{
                padding: "12px 14px",
                background: "#ffffff",
                border: "1px solid #e0e0e0",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "10px",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "11.5px",
                    color: "#525252",
                    marginBottom: "4px",
                  }}
                >
                  <strong style={{ color: "#0f62fe" }}>
                    Trạm {String(index + 1).padStart(2, "0")} · {station.lessonCode}
                  </strong>
                  <span>{station.sourceBook.split(",")[0]}</span>
                </div>
                <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#161616", lineHeight: 1.35 }}>
                  {station.titleVi}
                </div>
                <div style={{ fontSize: "12px", color: "#525252", marginTop: "4px", lineHeight: 1.4 }}>
                  2D: {station.title2dVi}
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                <Link
                  href={buildStationStudioUrl(station, "3d")}
                  className={`${styles.cdsBtn} ${styles.cdsBtnPrimary} ${styles.cdsBtnSmall}`}
                  style={{ minHeight: "32px", padding: "4px 10px", fontSize: "12px" }}
                >
                  Thiết bị 3D ↗
                </Link>
                <Link
                  href={buildStationStudioUrl(station, "2d")}
                  className={`${styles.cdsBtn} ${styles.cdsBtnSmall}`}
                  style={{ minHeight: "32px", padding: "4px 10px", fontSize: "12px" }}
                >
                  Sơ đồ 2D ↗
                </Link>
                <Link
                  href={buildStationStudioUrl(station, "split")}
                  className={`${styles.cdsBtn} ${styles.cdsBtnGhost} ${styles.cdsBtnSmall}`}
                  style={{ minHeight: "32px", padding: "4px 8px", fontSize: "12px" }}
                >
                  3D + 2D ↗
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
