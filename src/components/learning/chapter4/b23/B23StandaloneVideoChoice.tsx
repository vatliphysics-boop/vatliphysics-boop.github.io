"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { B23DualVideoPlayer, type B23VideoAnswerRecord } from "./B23DualVideoPlayer";

export function B23StandaloneVideoChoice({
  defaultTab = "anim2d",
  autoScrollOnQuery = false,
}: {
  readonly defaultTab?: "anim2d" | "webmp4";
  readonly autoScrollOnQuery?: boolean;
}) {
  const [answers, setAnswers] = useState<Record<string, B23VideoAnswerRecord>>({});

  useEffect(() => {
    if (!autoScrollOnQuery || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("bai")?.toUpperCase() === "B23" || window.location.hash.toUpperCase() === "#B23") {
      const timer = window.setTimeout(() => {
        document.getElementById("B23")?.scrollIntoView({ behavior: "auto", block: "start" });
      }, 120);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [autoScrollOnQuery]);

  return (
    <div style={{ display: "grid", gap: "12px" }}>
      <B23DualVideoPlayer
        teacherVideoChoice="both"
        defaultTab={defaultTab}
        answers={answers}
        onRecordAnswer={(qId, ok, note) => {
          setAnswers((prev) => {
            const old = prev[qId];
            return {
              ...prev,
              [qId]: {
                tries: (old?.tries ?? 0) + 1,
                firstOk: old ? old.firstOk : ok,
                done: Boolean(old?.done || ok),
                note: note ?? old?.note,
              },
            };
          });
        }}
      />
      <div>
        <Link
          href="/hoc-lieu/truc-quan?bai=B23"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "8px 14px",
            borderRadius: "8px",
            background: "#203090",
            color: "#ffffff",
            fontSize: "13.5px",
            fontWeight: 700,
            textDecoration: "none",
          }}
        >
          Mở trọn bộ nhánh Bài 23 – Hiện tượng phóng xạ (4 giai đoạn Bảng 3 + 5 trạm 3D/2D) →
        </Link>
      </div>
    </div>
  );
}
