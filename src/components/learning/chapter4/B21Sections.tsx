"use client";

import { useState } from "react";
import { Nuclide } from "@/components/learning/Nuclide";
import { AtomicModelsComparisonSim } from "@/components/learning/AtomicModelsComparisonSim";
import { SGK_TABLE_21_1 } from "@/lib/chapter4-lessons";
import { RutherfordApparatusV3 } from "@/simulations-v3/apparatus/rutherford/RutherfordApparatusV3";
import { MassSpectrometerApparatusV3 } from "@/simulations-v3/apparatus/mass-spectrometer/MassSpectrometerApparatusV3";
import styles from "../NuclearLabManual.module.css";
import {
  B21AfterTransferSection,
  B21PreSetupSection,
  B21_PREDICTION_CHOICES,
} from "./B21PreAndTransfer";
import {
  createNotebookPatcher,
  type Chapter4SectionModuleProps,
} from "./shared-section-ui";

export function B21Sections(props: Chapter4SectionModuleProps) {
  const { lessonCode, section, notebook, onPatchNotebook, onMarkSectionComplete, onJumpToSection } = props;
  const patchNotebook = createNotebookPatcher(lessonCode, onPatchNotebook);
  const [isoCheckedLocal, setIsoCheckedLocal] = useState(false);

  const lockedId = notebook.initialPredictionChoice ?? notebook.preClassPredictionChoice;
  const lockedLabel = B21_PREDICTION_CHOICES.find((c) => c.id === lockedId)?.label;
  const lockedReason = notebook.initialPredictionReason ?? notebook.preClassPredictionReason ?? "";

  if (section.kind === "b21_pre_rutherford") {
    return <B21PreSetupSection {...props} />;
  }

  if (section.kind === "b21_rutherford_v3") {
    return (
      <RutherfordApparatusV3
        onProgress={(done) => onMarkSectionComplete(section.id, done)}
        lockedPhase1Prediction={
          lockedLabel
            ? {
                choiceLabel: lockedLabel,
                reason: lockedReason,
                bringQuestion: notebook.preClassWork?.bringToClassQuestion,
              }
            : null
        }
        onOpenPhase1={() => onJumpToSection("b21-pre-setup")}
      />
    );
  }

  if (section.kind === "b21_atomic_models") {
    return (
      <AtomicModelsComparisonSim
        onProgress={(done) => onMarkSectionComplete(section.id, done)}
      />
    );
  }

  if (section.kind === "b21_structure_size") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <MassSpectrometerApparatusV3
          mode="size_table"
          onProgress={(done) => onMarkSectionComplete(section.id, done)}
        />

        <div className={styles.tableScroll} style={{ margin: 0 }}>
          <table className={styles.cdsTable} aria-label="Bảng 21.1 Kích thước của một số hạt nhân SGK trang 94">
            <caption>
              Bảng 21.1 SGK tr. 94 — So sánh bán kính nguyên tử (<code>10⁻¹⁰ m</code>) và bán kính hạt nhân thực nghiệm / công thức <code>R = 1,2·10⁻¹⁵·A¹/³ (m)</code>
            </caption>
            <thead>
              <tr>
                <th scope="col">Nguyên tố</th>
                <th scope="col">Hạt nhân</th>
                <th scope="col" className={styles.numCell}>Bán kính nguyên tử (10⁻¹⁰ m)</th>
                <th scope="col" className={styles.numCell}>Bán kính hạt nhân thực nghiệm (10⁻¹⁵ m)</th>
                <th scope="col" className={styles.numCell}>R = 1,2·A¹/³ (10⁻¹⁵ m)</th>
              </tr>
            </thead>
            <tbody>
              {SGK_TABLE_21_1.map((row) => (
                <tr key={`${row.symbol}-${row.massNumberA}`}>
                  <th scope="row">{row.elementName}</th>
                  <td>
                    <Nuclide sym={row.symbol} a={row.massNumberA} z={row.z} />
                  </td>
                  <td className={styles.numCell}>{row.atomicRadius10m10}</td>
                  <td className={styles.numCell}>{row.nuclearRadius10m15}</td>
                  <td className={styles.numCell}>{row.formulaRadius10m15}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section.kind === "b21_symbol_isotopes") {
    const isoWork = notebook.symbolIsotopeWork ?? {};
    const h1N = isoWork.h1NeutronInput ?? "";
    const h2N = isoWork.h2NeutronInput ?? "";
    const h3N = isoWork.h3NeutronInput ?? "";
    const densityChoice = isoWork.densityChoice ?? "";
    const checked = Boolean(isoWork.checked) || isoCheckedLocal;

    const allIsoOk =
      h1N.trim() !== "" &&
      Number(h1N) === 0 &&
      h2N.trim() !== "" &&
      Number(h2N) === 1 &&
      h3N.trim() !== "" &&
      Number(h3N) === 2 &&
      densityChoice === "heavier_nucleus";

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <MassSpectrometerApparatusV3
          mode="isotopes"
          onProgress={(done) => onMarkSectionComplete(section.id, done)}
        />

        <section style={{ border: "1px solid #d0d7de", background: "#ffffff", padding: "14px 16px" }}>
          <h4 style={{ margin: "0 0 8px", fontSize: "15px" }}>
            Kiểm chứng nhanh N = A − Z cho ba đồng vị <Nuclide sym="H" a={1} z={1} />,{" "}
            <Nuclide sym="H" a={2} z={1} />, <Nuclide sym="H" a={3} z={1} /> (SGK tr. 95)
          </h4>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: "10px",
              marginBottom: "10px",
            }}
          >
            {[
              ["¹₁H (Protium)", h1N, "h1NeutronInput"],
              ["²₁H (Deuterium)", h2N, "h2NeutronInput"],
              ["³₁H (Tritium)", h3N, "h3NeutronInput"],
            ].map(([lbl, val, field]) => (
              <label key={field} style={{ fontSize: "13px", fontWeight: 700 }}>
                Số neutron N của {lbl}:
                <input
                  type="number"
                  value={val}
                  onChange={(e) => {
                    setIsoCheckedLocal(false);
                    patchNotebook((cur) => ({
                      ...cur,
                      symbolIsotopeWork: {
                        ...cur.symbolIsotopeWork,
                        [field]: e.target.value,
                        checked: false,
                      },
                    }));
                  }}
                  style={{ display: "block", width: "100%", marginTop: "4px", minHeight: "38px", padding: "6px 8px", border: "1px solid #8d8d8d" }}
                />
              </label>
            ))}
          </div>

          <fieldset style={{ border: "none", padding: 0, margin: "0 0 10px" }}>
            <legend style={{ fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}>
              Vì sao các đồng vị của cùng một nguyên tố có khối lượng riêng khác nhau và tách thành nhiều đỉnh trên khối phổ kế?
            </legend>
            {[
              ["heavier_nucleus", "Cùng số proton Z nhưng khác số neutron N = A − Z nên khối lượng nguyên tử m khác nhau (R = mv / qB khác nhau)."],
              ["more_protons", "Các đồng vị của cùng nguyên tố có số proton Z khác nhau."],
            ].map(([val, label]) => (
              <label key={val} style={{ display: "flex", gap: "8px", marginBottom: "6px", fontSize: "13.5px", cursor: "pointer" }}>
                <input
                  type="radio"
                  name="b21-iso-density"
                  checked={densityChoice === val}
                  onChange={() => {
                    setIsoCheckedLocal(false);
                    patchNotebook((cur) => ({
                      ...cur,
                      symbolIsotopeWork: { ...cur.symbolIsotopeWork, densityChoice: val, checked: false },
                    }));
                  }}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>

          <button
            type="button"
            className={`${styles.cdsBtn} ${styles.cdsBtnPrimary} ${styles.cdsBtnSmall}`}
            onClick={() => {
              setIsoCheckedLocal(true);
              patchNotebook((cur) => ({
                ...cur,
                symbolIsotopeWork: { ...cur.symbolIsotopeWork, checked: true },
              }));
              if (allIsoOk) onMarkSectionComplete(section.id, true);
            }}
          >
            Kiểm tra N = A − Z
          </button>

          {checked && (
            <p role="status" style={{ margin: "8px 0 0", fontSize: "13px", fontWeight: 600, color: allIsoOk ? "#198038" : "#b42332" }}>
              {allIsoOk
                ? "✓ Chính xác! N lần lượt bằng 0, 1, 2 cho ¹H, ²H, ³H."
                : "Kiểm tra lại N = A − Z của ¹H (0), ²H (1), ³H (2) và câu giải thích đồng vị."}
            </p>
          )}
        </section>
      </div>
    );
  }

  if (section.kind === "b21_after_transfer") {
    return <B21AfterTransferSection {...props} />;
  }

  return null;
}
