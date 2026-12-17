"use client";

import { useState } from "react";
import { Building2, Check, Gift, Sparkles } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Text, edItem, edList, edText, items, link, text } from "@/components/cms/editable";
import { enterprisePlan, paidPlans, planForUsers, trialPlan, usd, type Billing, type PaidPlan } from "@/content/pricing";
import { cn } from "@/lib/cn";

/*
 * The pricing block on /pricing/: a Monthly / Annual switch, the free trial and the three
 * self-serve plans, then Enterprise beside the "How many recruiters on your desk?" slider.
 * The slider recommends the smallest plan that fits and highlights its card.
 *
 * All copy comes from cms.json `pricing` (plans, prices and labels). Prices shown as entered are
 * editable; computed ones (yearly totals, savings, price per recruiter) follow the plan prices.
 */

const P = "pricing";

/** A price from cms.json, shown as "$1,199" with the number editable. Give it key={path}. */
function Usd({ path, value }: { path: string; value: number }) {
  return (
    <>
      $<span {...edText(path)}>{value.toLocaleString("en-US")}</span>
    </>
  );
}

function BillingSwitch({ billing, onChange }: { billing: Billing; onChange: (b: Billing) => void }) {
  const opts: Billing[] = ["monthly", "annual"];
  return (
    <div role="radiogroup" aria-label="Billing" className="relative grid grid-cols-2 rounded-full border border-white/20 bg-black/25 p-1 backdrop-blur-sm">
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-white transition-transform duration-300",
          billing === "annual" && "translate-x-full",
        )}
      />
      {opts.map((id) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={billing === id}
          onClick={() => onChange(id)}
          className={cn(
            "relative z-10 flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-medium transition-colors sm:px-6",
            billing === id ? "text-[#03140b]" : "text-white/75 hover:text-white",
          )}
        >
          <Text path={`${P}.billing.${id}`} />
          {id === "annual" && (
            <span
              {...edText(`${P}.billing.save`)}
              className={cn("rounded-full px-1.5 py-px text-[11px] font-bold", billing === "annual" ? "bg-mh-600 text-white" : "bg-mh-400 text-[#062012]")}
            >
              {text(`${P}.billing.save`)}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/** A plan's bullet list: `path` is a cms.json list of strings. */
function FeatureList({ path, className }: { path: string; className?: string }) {
  return (
    <ul className={cn("mt-7 space-y-3 border-t border-white/[0.07] pt-6", className)} {...edList(path)}>
      {items<string>(path).map(([, i, p]) => (
        <li key={i} {...edItem(i)} className="flex gap-3 text-[14.5px] leading-snug text-fg/90">
          <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-mh-400" />
          <Text path={p} />
        </li>
      ))}
    </ul>
  );
}

function FitsBadge({ className }: { className: string }) {
  return (
    <span {...edText(`${P}.labels.fits`)} className={className}>
      {text(`${P}.labels.fits`)}
    </span>
  );
}

function PlanCard({ plan, billing, fits }: { plan: PaidPlan; billing: Billing; fits: boolean }) {
  const price = plan[billing];
  const yearly = plan.annual * 12;
  const saving = (plan.monthly - plan.annual) * 12;
  return (
    <article
      className={cn(
        "relative flex flex-col rounded-[22px] border p-7 shadow-[0_40px_90px_-50px_rgb(0_0_0/0.9)] transition-[translate,border-color,box-shadow] duration-300 hover:-translate-y-1 sm:p-8",
        plan.featured ? "border-white/30 bg-panel-2" : "border-white/[0.14] bg-[#0e100f]/85 backdrop-blur-md",
        fits ? "border-mh-400/70 ring-1 ring-mh-400/50" : "hover:border-white/30",
      )}
    >
      {(plan.tag || fits) && (
        <span className="absolute -top-3 left-7 flex gap-1.5">
          {plan.tag && (
            <span {...edText(`${plan.path}.tag`)} className="rotate-[-3deg] rounded-md bg-mh-400 px-2.5 py-1 text-[11px] font-bold text-[#062012]">
              {plan.tag}
            </span>
          )}
          {fits && <FitsBadge className="rotate-[2deg] rounded-md bg-white px-2.5 py-1 text-[11px] font-bold text-[#0b0b0c]" />}
        </span>
      )}
      <Text as="h2" path={`${plan.path}.name`} className="text-lg font-semibold tracking-[-0.02em] text-fg" />
      <Text as="p" path={`${plan.path}.blurb`} className="mt-2 min-h-[44px] text-[14.5px] leading-relaxed text-muted" />
      <p className="mt-5 flex items-baseline gap-1">
        <span className="text-[46px] font-semibold leading-none tracking-[-0.05em] tabular-nums text-fg">
          <Usd key={billing} path={`${plan.path}.${billing}`} value={price} />
        </span>
        <Text path={`${P}.labels.perMonth`} className="text-sm text-muted" />
      </p>
      <p className="mt-2 min-h-[40px] text-[13px] leading-snug text-muted">
        {billing === "annual" ? (
          <>
            {usd(yearly)} <Text path={`${P}.labels.billedYearly`} />
            <span className="block font-medium text-mh-300">
              <Text path={`${P}.labels.youSave`} /> {usd(saving)} <Text path={`${P}.labels.aYear`} />
            </span>
          </>
        ) : (
          <>
            <Text path={`${P}.labels.billedMonthly`} />
            <span className="block">
              <Text path={`${P}.labels.or`} /> <Usd path={`${plan.path}.annual`} value={plan.annual} />{" "}
              <Text path={`${P}.labels.billedAnnually`} />
            </span>
          </>
        )}
      </p>
      <ButtonLink {...link(`${plan.path}.cta`)} variant={plan.featured ? "primary" : "secondary"} className="mt-6 w-full" arrow={plan.featured} />
      <FeatureList path={`${plan.path}.features`} />
    </article>
  );
}

/** The free trial: a lit card with a credit meter, so "$10 to spend" reads at a glance. */
function TrialCard() {
  const T = `${P}.trial`;
  return (
    <article className="group relative flex flex-col rounded-[22px] border border-sun-300/40 p-7 shadow-[0_40px_90px_-50px_rgb(0_0_0/0.9)] transition-[translate,border-color] duration-300 hover:-translate-y-1 hover:border-sun-300/70 sm:p-8">
      <span {...edText(`${T}.tag`)} className="absolute -top-3 left-7 z-10 rotate-[-3deg] rounded-md bg-sun-400 px-2.5 py-1 text-[11px] font-bold text-[#2a1a02]">
        {text(`${T}.tag`)}
      </span>
      <div aria-hidden className="bg-backdrop absolute inset-0 rounded-[22px] opacity-90" />
      <div aria-hidden className="absolute inset-0 rounded-[22px] bg-[linear-gradient(180deg,rgb(9_9_10/0.35),rgb(9_9_10/0.82)_55%)]" />
      <div className="relative flex flex-1 flex-col">
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-[-0.02em] text-white">
          <Gift aria-hidden className="size-[18px] text-sun-300" />
          <Text path={`${T}.name`} />
        </h2>
        <Text as="p" path={`${T}.blurb`} className="mt-2 min-h-[44px] text-[14.5px] leading-relaxed text-white/80" />
        <p className="mt-5 flex items-baseline gap-1">
          <Text path={`${T}.price`} className="text-[46px] font-semibold leading-none tracking-[-0.05em] text-white" />
          <Text path={`${T}.unit`} className="text-sm text-white/75" />
        </p>
        <div aria-hidden className="mt-3 rounded-xl border border-white/15 bg-black/30 p-3 backdrop-blur-sm transition-colors duration-300 group-hover:border-mh-400/40">
          <span className="flex items-baseline justify-between text-[12px] text-white/75">
            <Text path={`${T}.meterLabel`} />
            <span className="font-semibold tabular-nums text-sun-200">
              <Usd path={`${P}.trialCredit`} value={trialPlan.credit} />
              .00
            </span>
          </span>
          <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/10">
            <span className="block h-full w-full origin-left rounded-full bg-[linear-gradient(90deg,var(--color-mh-400),var(--color-sun-400))] transition-transform duration-700 ease-out group-hover:scale-x-[0.82]" />
          </span>
          <Text path={`${T}.meterNote`} className="mt-2 block text-[11px] leading-snug text-white/60" />
        </div>
        <ButtonLink {...link(`${T}.cta`)} variant="sun" className="mt-6 w-full" arrow />
        <FeatureList path={`${P}.trialFeatures`} className="border-white/15" />
      </div>
    </article>
  );
}

function EnterpriseCard({ fits }: { fits: boolean }) {
  const E = `${P}.enterprise`;
  return (
    <article
      className={cn(
        "relative flex flex-col rounded-[22px] border bg-[#0e100f]/85 p-7 shadow-[0_40px_90px_-50px_rgb(0_0_0/0.9)] backdrop-blur-md transition-[translate,border-color] duration-300 hover:-translate-y-1 sm:p-8",
        fits ? "border-mh-400/70 ring-1 ring-mh-400/50" : "border-white/[0.14] hover:border-white/30",
      )}
    >
      {fits && <FitsBadge className="absolute -top-3 left-7 rotate-[2deg] rounded-md bg-white px-2.5 py-1 text-[11px] font-bold text-[#0b0b0c]" />}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-[-0.02em] text-fg">
            <Building2 aria-hidden className="size-[18px] text-mh-300" />
            <Text path={`${E}.name`} />
          </h2>
          <Text as="p" path={`${E}.blurb`} className="mt-2 text-[14.5px] leading-relaxed text-muted" />
        </div>
        <p className="text-right">
          <Text path={`${E}.priceLabel`} className="block text-[40px] font-semibold leading-none tracking-[-0.05em] text-fg" />
          <span className="mt-1.5 block text-[13px] text-muted">
            <Text path={`${E}.fromLabel`} /> <Usd path={`${E}.from`} value={enterprisePlan.from} /> <Text path={`${E}.terms`} />
          </span>
        </p>
      </div>
      <ul className="mt-7 grid gap-x-6 gap-y-3 border-t border-white/[0.07] pt-6 sm:grid-cols-2" {...edList(`${E}.features`)}>
        {items<string>(`${E}.features`).map(([, i, p]) => (
          <li key={i} {...edItem(i)} className="flex gap-3 text-[14.5px] leading-snug text-fg/90">
            <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-mh-400" />
            <Text path={p} />
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-7">
        <ButtonLink {...link(`${E}.cta`)} variant="primary" className="w-full sm:w-fit" arrow />
      </div>
    </article>
  );
}

const MAX = 40;

function DeskSlider({ seats, onSeats, billing }: { seats: number; onSeats: (n: number) => void; billing: Billing }) {
  const S = `${P}.slider`;
  const plan = planForUsers(seats);
  const pct = ((seats - 1) / (MAX - 1)) * 100;
  const tiers = [
    ...paidPlans.map((p, i) => ({ id: p.id, path: p.path, range: `${i === 0 ? 1 : paidPlans[i - 1].users + 1}–${p.users}` })),
    { id: "enterprise", path: `${P}.enterprise`, range: `${paidPlans[paidPlans.length - 1].users + 1}+` },
  ];
  const active = plan?.id ?? "enterprise";
  const perSeat = plan ? Math.round(plan[billing] / seats) : null;
  const recommended = `${plan ? plan.path : `${P}.enterprise`}.name`;
  return (
    <div className="flex flex-col rounded-[22px] border border-white/[0.14] bg-[#0e100f]/85 p-7 shadow-[0_40px_90px_-50px_rgb(0_0_0/0.9)] backdrop-blur-md sm:p-8">
      <label htmlFor="seats" {...edText(`${S}.question`)} className="text-lg font-semibold tracking-[-0.02em] text-fg">
        {text(`${S}.question`)}
      </label>
      <div className="mt-6 flex items-center gap-4">
        <input
          id="seats"
          type="range"
          min={1}
          max={MAX}
          value={seats}
          onChange={(e) => onSeats(Number(e.target.value))}
          aria-describedby="seat-total"
          aria-valuetext={seats >= MAX ? `${MAX} or more recruiters` : `${seats} recruiter${seats === 1 ? "" : "s"}`}
          className="h-2 flex-1 cursor-pointer appearance-none rounded-full accent-mh-400 [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-mh-400 [&::-moz-range-thumb]:bg-canvas [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-mh-400 [&::-webkit-slider-thumb]:bg-canvas"
          style={{ background: `linear-gradient(90deg, #34e39c ${pct}%, rgb(255 255 255 / 0.1) ${pct}%)` }}
        />
        <output htmlFor="seats" className="grid h-10 min-w-12 place-items-center rounded-xl border border-white/10 bg-white/[0.04] px-3 text-base font-semibold tabular-nums text-fg">
          {seats >= MAX ? `${MAX}+` : seats}
        </output>
      </div>
      <ol aria-hidden className="mt-4 grid grid-cols-4 gap-1.5 text-center text-[11px]">
        {tiers.map((t) => (
          <li
            key={t.id}
            className={cn(
              "rounded-lg border px-1 py-1.5 transition-colors duration-300",
              t.id === active ? "border-mh-400/60 bg-mh-400/15 text-mh-100" : "border-white/[0.08] text-subtle",
            )}
          >
            <Text path={`${t.path}.name`} className="block font-semibold" />
            <span className="block tabular-nums">
              {t.range} <Text path={`${S}.users`} />
            </span>
          </li>
        ))}
      </ol>
      <div id="seat-total" aria-live="polite" className="bg-backdrop relative mt-6 overflow-hidden rounded-2xl p-6">
        <div aria-hidden className="absolute inset-0 bg-black/45" />
        <p className="relative flex items-center gap-2 text-sm font-medium text-white/85">
          <Sparkles aria-hidden className="size-4 text-sun-300" />
          <span>
            <Text path={`${S}.recommended`} /> <Text key={recommended} path={recommended} />
          </span>
        </p>
        {plan ? (
          <>
            <p className="relative mt-2 font-display text-[44px] font-bold leading-none tracking-[-0.04em] tabular-nums text-white">
              <Usd key={`${plan.path}.${billing}`} path={`${plan.path}.${billing}`} value={plan[billing]} />
              <Text path={`${P}.labels.perMonth`} className="ml-1 text-base font-medium tracking-normal text-white/75" />
            </p>
            <p className="relative mt-2 text-sm text-white/80">
              <Text key={billing} path={`${S}.${billing === "annual" ? "billedAnnually" : "billedMonthly"}`} /> · <Text path={`${S}.upTo`} />{" "}
              <span key={plan.path} {...edText(`${plan.path}.users`)}>
                {plan.users}
              </span>{" "}
              <Text path={`${S}.users`} /> · <Text path={`${S}.about`} /> {usd(perSeat ?? 0)} <Text path={`${S}.perRecruiter`} />
            </p>
          </>
        ) : (
          <>
            <Text as="p" path={`${P}.enterprise.priceLabel`} className="relative mt-2 font-display text-[44px] font-bold leading-none tracking-[-0.04em] text-white" />
            <p className="relative mt-2 text-sm text-white/80">
              <Text path={`${P}.enterprise.fromLabel`} /> <Usd path={`${P}.enterprise.from`} value={enterprisePlan.from} />{" "}
              <Text path={`${S}.enterpriseNote`} />
            </p>
          </>
        )}
      </div>
      {plan ? (
        <ButtonLink key="trial" {...link(`${P}.trial.cta`)} variant="sun" className="mt-6 w-full" arrow />
      ) : (
        <ButtonLink key="enterprise" {...link(`${P}.enterprise.cta`)} variant="primary" className="mt-6 w-full" arrow />
      )}
    </div>
  );
}

export function PricingTabs() {
  const [billing, setBilling] = useState<Billing>("monthly");
  const [seats, setSeats] = useState(5);
  const fit = planForUsers(seats)?.id ?? "enterprise";

  return (
    <div className="mx-auto max-w-[1180px]">
      <div className="flex justify-center">
        <BillingSwitch billing={billing} onChange={setBilling} />
      </div>

      <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <TrialCard />
        {paidPlans.map((p) => (
          <PlanCard key={p.id} plan={p} billing={billing} fits={fit === p.id} />
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <EnterpriseCard fits={fit === "enterprise"} />
        <DeskSlider seats={seats} onSeats={setSeats} billing={billing} />
      </div>

      <p className="mt-10 text-center text-sm text-subtle" {...edList(`${P}.notes`)}>
        {items<string>(`${P}.notes`).map(([, i, p]) => (
          <span key={i} {...edItem(i)}>
            {i > 0 && " · "}
            <Text path={p} className={i > 0 ? "whitespace-nowrap" : undefined} />
          </span>
        ))}
      </p>
    </div>
  );
}
