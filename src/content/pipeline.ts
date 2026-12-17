import {
  CalendarCheck,
  FileCheck2,
  ListOrdered,
  Mic,
  ScanSearch,
  SlidersHorizontal,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import { cms } from "./cms";

/** The 7-stage pipeline, edited in cms.json (shared.pipeline.stages). */
export const stagesPath = "shared.pipeline.stages";

const icons: Record<string, LucideIcon> = {
  scan: ScanSearch,
  sliders: SlidersHorizontal,
  list: ListOrdered,
  userCheck: UserCheck,
  calendar: CalendarCheck,
  mic: Mic,
  report: FileCheck2,
};

export type Stage = {
  n: string;
  title: string;
  short: string;
  icon: LucideIcon;
  human?: boolean;
};

/** Stage numbers ("01" to "07") follow the order in cms.json. */
export const stages: Stage[] = cms.shared.pipeline.stages.map((s, i) => ({
  n: String(i + 1).padStart(2, "0"),
  title: s.title,
  short: s.short,
  icon: icons[s.icon] ?? ScanSearch,
  human: s.human,
}));
