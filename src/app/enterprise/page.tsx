import type { Metadata } from "next";
import { SolutionPage } from "@/components/solutions/solution-page";
import { getSegment } from "@/content/segments";
import { cmsMetadata } from "@/lib/metadata";

const segment = getSegment("enterprise");

export const metadata: Metadata = cmsMetadata(segment.path, {
  title: segment.meta.title,
  description: segment.meta.description,
  path: segment.href,
});

export default function EnterprisePage() {
  return <SolutionPage segment={segment} />;
}
