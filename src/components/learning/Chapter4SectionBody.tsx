"use client";

import { B21Sections } from "./chapter4/B21Sections";
import { B22Sections } from "./chapter4/B22Sections";
import { B23Sections } from "./chapter4/B23Sections";
import { B24Sections } from "./chapter4/B24Sections";
import { B25Sections } from "./chapter4/B25Sections";
import {
  VerifiedFlowVideoBlock,
  type Chapter4SectionModuleProps,
} from "./chapter4/shared-section-ui";

export type Chapter4SectionBodyProps = Chapter4SectionModuleProps;

/**
 * Thin coordinator (< 60 lines) dispatching each Chapter IV lesson (B21–B25)
 * to its dedicated modular section suite backed by V3 experimental apparatuses.
 */
export function Chapter4SectionBody(props: Chapter4SectionBodyProps) {
  const { lessonCode, section } = props;

  return (
    <div>
      <VerifiedFlowVideoBlock url={section.flowVideoUrl} title={section.title} />
      {lessonCode === "B21" && <B21Sections {...props} />}
      {lessonCode === "B22" && <B22Sections {...props} />}
      {lessonCode === "B23" && <B23Sections {...props} />}
      {lessonCode === "B24" && <B24Sections {...props} />}
      {lessonCode === "B25" && <B25Sections {...props} />}
    </div>
  );
}
