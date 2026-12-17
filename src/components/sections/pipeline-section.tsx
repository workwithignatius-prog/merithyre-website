import { Fragment } from "react";
import { OvernightChips } from "@/components/sections/heading-chips";
import { PipelineTrack } from "@/components/sections/pipeline-track";
import { Label } from "@/components/ui/section-heading";
import { Rich, Text, edRich, has, text } from "@/components/cms/editable";

/**
 * "How it works": the 7-stage pipeline presented on its own lit stage.
 * `path` is the heading ({ eyebrow, title, body? }); the stages are always shared.pipeline.
 * The heading is SectionHeading's markup, written out because its line break only applies from sm up.
 */
export function PipelineSection({ id, path = "shared.pipeline" }: { id?: string; path?: string }) {
  const title = `${path}.title`;
  return (
    <section id={id} className="px-5 py-14 sm:px-6 sm:py-20">
      <div className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[32px] border border-white/[0.08] bg-[#0c0d0f] px-6 pb-14 pt-14 sm:px-10 sm:pb-16 sm:pt-20">
        {/* light falling on the stage from above, a warmer pool where the human decision sits */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-[radial-gradient(55%_100%_at_50%_0%,rgb(47_154_104/0.17),transparent_75%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[320px] bg-[radial-gradient(40%_100%_at_50%_100%,rgb(231_165_82/0.08),transparent_75%)]"
        />
        <div className="relative">
          <div className="relative">
            <OvernightChips />
            <div className="reveal max-w-3xl mx-auto text-center">
              <Label>
                <Text path={`${path}.eyebrow`} />
              </Label>
              <h2
                {...edRich(title)}
                className="mt-3 font-display text-[clamp(2.1rem,4.4vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.035em] text-fg"
              >
                {text(title)
                  .split("\n")
                  .map((line, i) => (
                    <Fragment key={i}>
                      {i > 0 && <br className="hidden sm:inline" />}
                      <Rich value={line} />
                    </Fragment>
                  ))}
              </h2>
              {has(`${path}.body`) && (
                <p className="mt-5 text-[17px] leading-relaxed sm:text-lg text-muted mx-auto max-w-2xl">
                  <Text path={`${path}.body`} />
                </p>
              )}
            </div>
          </div>
          <div className="mt-16">
            <PipelineTrack />
          </div>
        </div>
      </div>
    </section>
  );
}
