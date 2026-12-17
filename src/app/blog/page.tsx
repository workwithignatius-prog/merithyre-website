import type { Metadata } from "next";
import { PageHero } from "@/components/sections/page-hero";
import { CtaBand } from "@/components/sections/cta-band";
import { PostCard } from "@/components/blog/post-card";
import { BlogGrid } from "@/components/blog/blog-grid";
import { JsonLd } from "@/components/seo/json-ld";
import { EditPage, Text } from "@/components/cms/editable";
import { blogCategories, posts, toSummary } from "@/content/blog";
import { cmsMetadata, cmsSeo } from "@/lib/metadata";
import { abs, breadcrumbSchema, graph, organizationId, webPageSchema } from "@/lib/schema";

const seoDefaults = {
  title: "Blog: AI Recruiting Guides and Hiring Insights",
  description:
    "Practical guides on AI recruiting, structured interviews, NYC Local Law 144 and staffing workflows, from a team that ran a staffing agency for 20 years.",
};
const { description } = cmsSeo("pages.blog", seoDefaults);

export const metadata: Metadata = cmsMetadata("pages.blog", { ...seoDefaults, path: "/blog/" });

export default function BlogPage() {
  const [latest, ...rest] = posts;
  return (
    <>
      <EditPage path="pages.blog" />
      <JsonLd
        data={graph(
          webPageSchema({ type: "CollectionPage", path: "/blog/", name: "MeritHyre Blog", description }),
          {
            "@type": "Blog",
            "@id": `${abs("/blog/")}#blog`,
            name: "MeritHyre Blog",
            url: abs("/blog/"),
            description,
            publisher: { "@id": organizationId },
            blogPost: posts.map((p) => ({
              "@type": "BlogPosting",
              headline: p.title,
              url: abs(`/blog/${p.slug}/`),
              datePublished: p.date,
              dateModified: p.modified,
              image: abs(p.image.src),
            })),
          },
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog/" },
          ]),
        )}
      />
      <PageHero
        path="pages.blog.hero"
        after={<PostCard post={toSummary(latest)} feature />}
      />

      <section aria-labelledby="all-posts" className="px-5 py-14 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-[1180px]">
          <Text
            as="h2"
            id="all-posts"
            path="pages.blog.allArticles"
            className="font-display text-[clamp(1.8rem,3.4vw,2.6rem)] font-bold tracking-[-0.035em] text-fg"
          />
          <div className="mt-8">
            <BlogGrid posts={rest.map(toSummary)} categories={blogCategories.filter((c) => rest.some((p) => p.category === c))} />
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
