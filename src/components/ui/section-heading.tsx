import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Text, has } from "@/components/cms/editable";

/** Small section label: plain text, no pill, no glow. */
export function Label({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-[15px] font-medium text-mh-300", className)}>{children}</p>;
}

type Props = {
  /** cms.json path of { eyebrow?, title, body? }: makes the heading editable. */
  path?: string;
  eyebrow?: string;
  title?: ReactNode;
  body?: ReactNode;
  align?: "left" | "center";
  /** Optional <FloatChip>s placed in the empty space either side of a centred heading (desktop). */
  decor?: ReactNode;
  /** "light" for headings on paper sections. */
  tone?: "dark" | "light";
  className?: string;
  /** id for the <h2>, for aria-labelledby. */
  titleId?: string;
};

export function SectionHeading({ path, eyebrow, title, body, align = "center", decor, tone = "dark", className, titleId }: Props) {
  const light = tone === "light";
  const eyebrowNode = path && has(`${path}.eyebrow`) ? <Text path={`${path}.eyebrow`} /> : eyebrow;
  const titleNode = path ? <Text path={`${path}.title`} rich /> : title;
  const bodyNode = path ? (has(`${path}.body`) ? <Text path={`${path}.body`} /> : null) : body;
  return (
    <div className={cn("relative", className)}>
      {decor}
      <div className={cn("reveal max-w-3xl", align === "center" && "mx-auto text-center")}>
        {eyebrowNode && <Label className={light ? "text-mh-700" : undefined}>{eyebrowNode}</Label>}
        <h2
          id={titleId}
          className={cn(
            "mt-3 font-display text-[clamp(2.1rem,4.4vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.035em]",
            light ? "text-ink" : "text-fg",
          )}
        >
          {titleNode}
        </h2>
        {bodyNode && (
          <p
            className={cn(
              "mt-5 text-[17px] leading-relaxed sm:text-lg",
              light ? "text-ink-muted" : "text-muted",
              align === "center" && "mx-auto max-w-2xl",
            )}
          >
            {bodyNode}
          </p>
        )}
      </div>
    </div>
  );
}
