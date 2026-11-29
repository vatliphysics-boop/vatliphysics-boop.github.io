"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

const VALID_CODES = new Set(["B21", "B22", "B23", "B24", "B25"]);

function LegacyAiRedirectInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const rawBai = sp.get("bai");
  const normalized = rawBai ? rawBai.trim().toUpperCase() : "";
  const code = VALID_CODES.has(normalized) ? normalized : "";
  const target = code
    ? `/hoc-lieu/ai-giao-vien?che-do=hoc-sinh&bai=${code}`
    : "/hoc-lieu/ai-giao-vien?che-do=hoc-sinh";

  useEffect(() => {
    router.replace(target);
  }, [router, target]);

  return (
    <div style={{ padding: "32px", textAlign: "center" }}>
      <p>Đang mở Không gian Trợ lý Học tập & Giáo viên…</p>
      <p style={{ marginTop: "12px" }}>
        <Link className="btn primary" href={target}>
          Tiếp tục →
        </Link>
      </p>
    </div>
  );
}

export default function StudentAIRedirectPage() {
  return (
    <Suspense fallback={<div style={{ padding: "32px" }}>Đang chuyển hướng…</div>}>
      <LegacyAiRedirectInner />
    </Suspense>
  );
}
