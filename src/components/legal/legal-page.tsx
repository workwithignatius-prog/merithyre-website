import Link from "next/link";
import { ChevronRight, Mail } from "lucide-react";
import { Toc } from "@/components/blog/toc";
import { JsonLd } from "@/components/seo/json-ld";
import { legalPages, type LegalSlug } from "@/content/legal";
import { withBaseHtml } from "@/lib/base-path";
import { breadcrumbSchema, graph, webPageSchema } from "@/lib/schema";

const formatDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/** Privacy Policy and Terms of Service: dark header, the text on the light reading sheet, contents on the side. */
export function LegalPage({ slug }: { slug: LegalSlug }) {
  const page = legalPages[slug];
  const path = `/${slug}/`;
  const other = slug === "privacy-policy" ? legalPages["terms-of-service"] : legalPages["privacy-policy"];

  return (
    <>
      <JsonLd
        data={graph(
          webPageSchema({ path, name: page.title, description: page.description }),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: page.title, path },
          ]),
        )}
      />
      <article>
        <header className="relative px-5 pb-4 pt-12 sm:px-6 sm:pt-16">
          <div aria-hidden className="bg-hero-center pointer-events-none absolute inset-x-0 -top-40 bottom-0" />
          <div className="relative mx-auto max-w-[900px] text-center">
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center justify-center gap-1.5 text-sm text-white/65">
                <li className="flex items-center gap-1.5">
                  <Link href="/" className="-my-2 inline-block py-2 hover:text-white">
                    Home
                  </Link>
                  <ChevronRight aria-hidden className="size-3.5 text-white/40" />
                </li>
                <li aria-current="page" className="text-white/90">
                  {page.title}
                </li>
              </ol>
            </nav>
            <p className="mt-8 text-[15px] font-medium text-mh-200">Legal</p>
            <h1 className="mt-3 font-display text-[clamp(2.3rem,5vw,3.8rem)] font-bold leading-[1.04] tracking-[-0.035em] text-white">
              {page.title}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-white/80">{page.summary}</p>
            <p className="mt-6 text-sm text-white/65">
              Last updated <time dateTime={page.updated}>{formatDate(page.updated)}</time>
            </p>
          </div>
        </header>

        <div className="px-5 pb-16 pt-10 sm:px-6 sm:pb-24 sm:pt-12">
          <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-12">
            <div className="min-w-0">
              <details className="group mb-6 rounded-2xl border border-white/10 bg-panel px-5 py-4 lg:hidden">
                <summary className="cursor-pointer list-none text-sm font-medium text-fg [&::-webkit-details-marker]:hidden">
                  On this page <span className="text-subtle">({page.toc.length} sections)</span>
                </summary>
                <div className="mt-4">
                  <Toc items={page.toc} />
                </div>
              </details>
              <div className="rounded-[28px] bg-paper px-6 py-10 sm:px-12 sm:py-14">
                <div className="article legal mx-auto max-w-[720px]" dangerouslySetInnerHTML={{ __html: withBaseHtml(page.html) }} />
              </div>
            </div>

            <aside className="hidden lg:block">
              <div className="sticky top-28 space-y-6">
                <nav aria-label="On this page">
                  <p className="mb-3 text-xs font-medium uppercase tracking-[0.08em] text-subtle">On this page</p>
                  <Toc items={page.toc} />
                </nav>
                <div className="rounded-[22px] border border-white/10 bg-panel p-5">
                  <p className="flex items-center gap-2 text-sm font-semibold text-fg">
                    <Mail aria-hidden className="size-4 text-mh-300" />
                    Questions?
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    Email{" "}
                    <a href={`mailto:${page.contactEmail}`} className="font-medium text-mh-300 hover:text-mh-200">
                      {page.contactEmail}
                    </a>{" "}
                    and we will reply within one business day.
                  </p>
                  <Link href={other.path} className="mt-4 inline-flex items-center gap-1 py-1 text-sm font-medium text-fg hover:text-mh-200">
                    Read our {other.title}
                    <ChevronRight aria-hidden className="size-3.5" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
          <div className="mx-auto mt-8 flex max-w-[1180px] flex-col items-center gap-1 text-center text-sm text-subtle lg:hidden">
            <p>
              Questions? Email{" "}
              <a href={`mailto:${page.contactEmail}`} className="-my-2 inline-block py-2 font-medium text-mh-300">
                {page.contactEmail}
              </a>
            </p>
            <Link href={other.path} className="inline-flex items-center gap-1 py-2 font-medium text-fg">
              Read our {other.title}
              <ChevronRight aria-hidden className="size-3.5" />
            </Link>
          </div>
        </div>
      </article>
    </>
  );
}
