"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PortalShell } from "@/components/PortalShell";
import { AIServiceButtons, StudentPhysicsChatboxPanel } from "@/components/learning/AIStudyHelp";
import { TeacherWorkroom } from "@/components/learning/TeacherWorkroom";

const VALID_CODES = new Set(["B21", "B22", "B23", "B24", "B25"]);

function UnifiedAIWorkspaceInner() {
  const sp = useSearchParams();
  const mode = sp.get("che-do") === "hoc-sinh" ? "student" : "teacher";
  const rawBai = (sp.get("bai") ?? "B21").trim().toUpperCase();
  const lessonCode = VALID_CODES.has(rawBai) ? rawBai : "B21";

  return (
    <PortalShell
      role={mode}
      active="tutor"
      publicLibrary
      floatingTutor={false}
      aiLessonCode={lessonCode}
      account={
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <Link
            className={`btn small ${mode === "student" ? "primary" : ""}`}
            href={`/hoc-lieu/ai-giao-vien?che-do=hoc-sinh&bai=${lessonCode}`}
          >
            Trợ lý Học sinh
          </Link>
          <Link
            className={`btn small ${mode === "teacher" ? "primary" : ""}`}
            href="/hoc-lieu/ai-giao-vien"
          >
            Công cụ Giáo viên
          </Link>
        </div>
      }
    >
      {mode === "student" ? (
        <div style={{ display: "grid", gap: "18px" }}>
          <header className="page-header">
            <div>
              <p className="page-kicker">Chương 4: Vật lí hạt nhân · B21–B25</p>
              <h1>Trợ lý học tập Vật lí hạt nhân</h1>
              <p className="page-description">
                Hỏi gợi mở Socratic theo từng bài B21–B25 bám sát SGK Kết nối tri thức, không giải hộ đáp án kiểm tra.
              </p>
            </div>
            <AIServiceButtons />
          </header>
          <StudentPhysicsChatboxPanel defaultLessonCode={lessonCode} publicLibrary embedded />
        </div>
      ) : (
        <>
          <header className="page-header">
            <div>
              <p className="page-kicker">Chương 4: Vật lí hạt nhân · B21–B25</p>
              <h1>Không gian hỗ trợ giáo viên & học sinh</h1>
              <p className="page-description">
                Biên soạn câu hỏi, tạo đề theo ma trận, chuẩn bị phiếu học tập 3 pha và kế hoạch bài dạy.
              </p>
            </div>
          </header>
          <TeacherWorkroom demo />
        </>
      )}
    </PortalShell>
  );
}

export default function UnifiedAIPage() {
  return (
    <Suspense fallback={<div style={{ padding: "32px" }}>Đang mở không gian trợ lý…</div>}>
      <UnifiedAIWorkspaceInner />
    </Suspense>
  );
}
