"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

const VALID_CODES = new Set(["B21", "B22", "B23", "B24", "B25"]);

function LegacyNuclearLabRedirectInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const raw = (sp.get("bai") ?? "B21").trim().toUpperCase();
  const code = VALID_CODES.has(raw) ? raw : "B21";
  const target = `/hoc-lieu/truc-quan?bai=${code}`;

  useEffect(() => {
    router.replace(target);
  }, [router, target]);

  return (
    <div style={{ padding: "32px", textAlign: "center" }}>
      <p>Đang chuyển tới Không gian Học tập Trực quan 3 pha V3 ({code})…</p>
      <p style={{ marginTop: "12px" }}>
        <Link className="btn primary" href={target}>
          Mở ngay {code} →
        </Link>
      </p>
    </div>
  );
}

export default function LegacyNuclearLabRedirectPage() {
  return (
    <Suspense fallback={<div style={{ padding: "32px" }}>Đang chuyển hướng tới phòng thí nghiệm V3…</div>}>
      <LegacyNuclearLabRedirectInner />
    </Suspense>
  );
}
