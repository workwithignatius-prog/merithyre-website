import { stages, stagesPath } from "@/content/pipeline";
import { Text, edItem, edList } from "@/components/cms/editable";
import { cn } from "@/lib/cn";

/** The 7-stage pipeline. Green = AI-run, amber = the human decision. Stages lift on hover. */
export function PipelineTrack() {
  return (
    <div className="reveal">
      <div className="mb-10 flex flex-wrap justify-center gap-6 text-sm text-muted">
        <span className="inline-flex items-center gap-2">
          <span className="size-2.5 rounded-[3px] bg-mh-400" />
          <Text path="shared.pipeline.legend.ai" />
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-2.5 rounded-[3px] bg-sun-400" />
          <Text path="shared.pipeline.legend.human" />
        </span>
      </div>

      <ol className="relative grid gap-6 lg:grid-cols-7 lg:gap-3" {...edList(stagesPath)}>
        {/* connector (desktop) */}
        <div aria-hidden className="absolute left-[7%] right-[7%] top-7 hidden h-px overflow-hidden bg-white/[0.12] lg:block">
          <span className="animate-beam absolute inset-y-0 left-0 w-1/5 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
        </div>
        {/* connector (mobile) */}
        <div aria-hidden className="absolute bottom-7 left-7 top-7 w-px bg-white/[0.12] lg:hidden" />

        {stages.map((s, i) => (
          <li key={i} {...edItem(i)} className="group relative flex cursor-default items-start gap-5 lg:flex-col lg:items-center lg:gap-0 lg:text-center">
            <div
              className={cn(
                "relative z-10 grid size-14 shrink-0 place-items-center rounded-2xl border bg-panel transition-[translate,border-color,background-color,color] duration-300 group-hover:-translate-y-1.5",
                s.human
                  ? "border-sun-400/60 bg-sun-400/10 text-sun-300 group-hover:border-sun-300 group-hover:bg-sun-400/20"
                  : "border-white/[0.12] text-mh-300 group-hover:border-mh-300/70 group-hover:bg-mh-400/10",
              )}
            >
              <s.icon aria-hidden className="size-6 transition-transform duration-300 group-hover:scale-110" />
            </div>
            <div className="pt-1 lg:pt-4">
              <p className={cn("text-xs font-medium", s.human ? "text-sun-300" : "text-subtle")}>{s.human ? `${s.n} · You` : s.n}</p>
              <Text as="h3" path={`${stagesPath}.${i}.title`} className="mt-1 font-sans text-[15px] font-semibold tracking-[-0.01em] text-fg" />
              <Text
                as="p"
                path={`${stagesPath}.${i}.short`}
                className="mt-1.5 text-[13.5px] leading-snug text-muted transition-colors duration-300 group-hover:text-white/85 lg:mx-auto lg:max-w-[150px]"
              />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
