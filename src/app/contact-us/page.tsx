import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, CalendarCheck, Handshake, LifeBuoy, Mail, MapPin, Phone, Sparkles, type LucideIcon } from "lucide-react";
import { ContactForm } from "@/components/contact/contact-form";
import { TopicLink } from "@/components/contact/topic-link";
import { ContactLocation } from "@/components/contact/location";
import { Faq } from "@/components/sections/faq";
import { SectionHeading } from "@/components/ui/section-heading";
import { contactFaqs, type ContactRoute } from "@/content/contact";
import { PageHero } from "@/components/sections/page-hero";
import { Glow } from "@/components/ui/decor";
import { ContactHeroChips } from "@/components/sections/heading-chips";
import { site } from "@/content/site";
import { cmsMetadata } from "@/lib/metadata";
import { JsonLd } from "@/components/seo/json-ld";
import { abs, breadcrumbSchema, graph, webPageSchema } from "@/lib/schema";
import { EditPage, Text, edItem, edLink, edList, edText, items, type ContentLink } from "@/components/cms/editable";

const page = "pages.contact";

export const metadata: Metadata = cmsMetadata(page, {
  title: "Book a Demo or Contact MeritHyre",
  absoluteTitle: true,
  description:
    "Book a 30-minute live demo of MeritHyre on a real role, or ask us anything. Call 650-374-4160 or email support@merithyre.ai. We reply within one business day.",
  path: "/contact-us/",
});

const routeIcons: Record<string, LucideIcon> = { sales: CalendarCheck, support: LifeBuoy, partners: Handshake, careers: Sparkles };

/*
 * The cards beside the form. The icon key also picks the contact detail a card shows:
 * "email" and "phone" link to the email and phone number in the site settings, and "office" shows the address.
 */
type Option = { icon: string; title: string; body?: string; link?: ContentLink };
const optionIcons: Record<string, LucideIcon> = { demo: CalendarCheck, email: Mail, phone: Phone, office: MapPin };

const optionLinkCls = "-mb-2 inline-block break-all py-2 text-sm font-medium text-mh-300 hover:text-mh-200";

function OptionLink({ o, p }: { o: Option; p: string }) {
  if (o.icon === "email") {
    return (
      <a href={`mailto:${site.contact.email}`} className={optionLinkCls} {...edText("settings.contact.email")}>
        {site.contact.email}
      </a>
    );
  }
  if (o.icon === "phone") {
    return (
      <a href={site.contact.phoneHref} className={optionLinkCls} {...edText("settings.contact.phone")}>
        {site.contact.phone}
      </a>
    );
  }
  if (!o.link?.href || !o.link.text) return null;
  return (
    <a
      href={o.link.href}
      {...(o.link.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
      className={optionLinkCls}
      {...edLink(`${p}.link`)}
    >
      <span data-mh-link-text="">{o.link.text}</span>
    </a>
  );
}

export default function ContactPage() {
  return (
    <>
      <EditPage path={page} />
      <JsonLd
        data={graph(
          webPageSchema({
            type: "ContactPage",
            path: "/contact-us/",
            name: "Contact MeritHyre",
            description: "Book a 30-minute live demo of MeritHyre on a real role, or ask us anything.",
          }),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Contact", path: "/contact-us/" },
          ]),
          {
            "@type": "FAQPage",
            "@id": `${abs("/contact-us/")}#faq`,
            mainEntity: contactFaqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          },
        )}
      />
      <PageHero path={`${page}.hero`} decor={<ContactHeroChips />} />
      <section className="relative px-5 pb-24 sm:px-6 sm:pb-32">
        <Glow color="teal" className="right-0 top-10 h-[520px] w-[720px]" />
        <div className="relative mx-auto grid max-w-[1100px] grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <ul className="grid content-start gap-3" {...edList(`${page}.options`)}>
            {items<Option>(`${page}.options`).map(([o, i, p]) => {
              const Icon = optionIcons[o.icon] ?? CalendarCheck;
              return (
                <li key={i} {...edItem(i)} className="card group flex gap-4 p-5 transition-[translate,border-color] duration-300 hover:-translate-y-0.5 hover:border-white/20">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-mh-300 transition-[scale,background-color] duration-300 group-hover:scale-110 group-hover:bg-mh-400/15">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <Text as="h2" path={`${p}.title`} className="text-[15px] font-semibold text-fg" />
                    {o.icon === "office" && !o.body ? (
                      // The office address from the site settings, one entry per line, shown on one line here.
                      <p className="mt-1 text-sm leading-relaxed text-muted" {...edList("settings.contact.address")}>
                        {items<string>("settings.contact.address").map(([line, li, lp]) => (
                          <span key={li} {...edItem(li)}>
                            {li > 0 && ", "}
                            <span {...edText(lp)}>{line}</span>
                          </span>
                        ))}
                      </p>
                    ) : (
                      <Text as="p" path={`${p}.body`} className="mt-1 text-sm leading-relaxed text-muted" />
                    )}
                    <OptionLink o={o} p={p} />
                  </div>
                </li>
              );
            })}
          </ul>
          <ContactForm />
        </div>
      </section>

      <ContactLocation />

      {/* What happens next */}
      <section aria-labelledby="next-steps-title" className="px-5 pb-24 sm:px-6 sm:pb-32">
        <div className="mx-auto max-w-[1100px]">
          <div className="reveal max-w-2xl">
            <Text as="p" path={`${page}.steps.eyebrow`} className="text-[15px] font-medium text-mh-300" />
            <Text
              as="h2"
              id="next-steps-title"
              path={`${page}.steps.title`}
              className="mt-3 font-display text-[clamp(1.9rem,3.6vw,2.8rem)] font-bold leading-[1.05] tracking-[-0.035em] text-fg"
            />
          </div>
          <ol className="mt-10 grid gap-4 md:grid-cols-3" {...edList(`${page}.steps.items`)}>
            {items<{ title: string; body: string }>(`${page}.steps.items`).map(([, i, p]) => (
              <li key={i} {...edItem(i)} className="reveal card relative overflow-hidden p-6" style={{ transitionDelay: `${i * 80}ms` }}>
                <span aria-hidden className="absolute -right-2 -top-6 font-display text-[110px] font-bold leading-none text-white/[0.04]">
                  {i + 1}
                </span>
                <span className="grid size-9 place-items-center rounded-full bg-mh-400/15 text-sm font-bold text-mh-300">{i + 1}</span>
                <Text as="h3" path={`${p}.title`} className="mt-5 text-lg font-semibold tracking-[-0.01em] text-fg" />
                <Text as="p" path={`${p}.body`} className="mt-2 text-[15px] leading-relaxed text-muted" />
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Who to talk to */}
      <section aria-labelledby="routes-title" className="px-5 pb-24 sm:px-6 sm:pb-32">
        <div className="mx-auto max-w-[1100px]">
          <div className="reveal max-w-2xl">
            <Text as="p" path={`${page}.routes.eyebrow`} className="text-[15px] font-medium text-mh-300" />
            <Text
              as="h2"
              id="routes-title"
              path={`${page}.routes.title`}
              className="mt-3 font-display text-[clamp(1.9rem,3.6vw,2.8rem)] font-bold leading-[1.05] tracking-[-0.035em] text-fg"
            />
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" {...edList(`${page}.routes.items`)}>
            {items<ContactRoute>(`${page}.routes.items`).map(([r, i, p]) => {
              const Icon = routeIcons[r.icon] ?? CalendarCheck;
              const linkCls = "mt-3 -mb-2 inline-flex items-center gap-1.5 py-2 text-sm font-medium text-mh-300 transition-colors hover:text-mh-200";
              return (
                <li
                  key={i}
                  {...edItem(i)}
                  className="reveal card group flex flex-col p-6 transition-[translate,border-color] duration-300 hover:-translate-y-0.5 hover:border-white/20"
                  style={{ transitionDelay: `${i * 70}ms` }}
                >
                  <span className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-mh-300 transition-[scale,background-color] duration-300 group-hover:scale-110 group-hover:bg-mh-400/15">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <Text as="h3" path={`${p}.title`} className="mt-5 text-[17px] font-semibold text-fg" />
                  <Text as="p" path={`${p}.body`} className="mt-2 flex-1 text-[15px] leading-relaxed text-muted" />
                  {r.topic ? (
                    <TopicLink topic={r.topic} className={linkCls}>
                      <Text path={`${p}.cta`} />
                      <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                    </TopicLink>
                  ) : (
                    // No topic: the support card, which emails the address in the site settings.
                    <div className="mt-3 flex flex-wrap gap-x-4">
                      <a href={`mailto:${site.contact.email}`} className={linkCls.replace("mt-3 ", "")}>
                        <Text path={`${p}.cta`} />
                        <ArrowRight aria-hidden className="size-3.5" />
                      </a>
                      {r.signIn && (
                        <a href={site.loginHref} className={linkCls.replace("mt-3 ", "")}>
                          <Text path={`${p}.signIn`} />
                          <ArrowUpRight aria-hidden className="size-3.5" />
                        </a>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" aria-label="Frequently asked questions" className="px-5 pb-28 sm:px-6 sm:pb-36">
        <div className="mx-auto grid max-w-[1100px] gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading align="left" path={`${page}.faqHeading`} />
          </div>
          <div className="reveal">
            <Faq path={`${page}.faq`} />
          </div>
        </div>
      </section>
    </>
  );
}
