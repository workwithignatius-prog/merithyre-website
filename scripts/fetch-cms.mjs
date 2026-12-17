// npm run cms:fetch
//
// Downloads the published content from WordPress (the MeritHyre CMS plugin's export) and writes
// the files the site is built from:
//   src/content/cms.json          Website, Pricing and Testimonials screens
//   src/content/blog/posts.json   blog posts (article HTML, contents, cover, SEO fields)
//   src/content/legal.json        Privacy Policy and Terms of Service
//   public/cms-media/             every picture, as WebP, plus JPG share images for the covers
//
// WORDPRESS_URL is the WordPress address, e.g. https://cms.merithyre.ai. Without it the script
// does nothing and the site builds from the content already in git.
//
// If something required is missing (a plan without a price, an empty phone number...), the script
// stops with a message and changes nothing, so a half-finished edit never reaches the live site.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { cleanArticle, textOf } from "./cms/html.mjs";
import { parse } from "node-html-parser";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const base = (process.env.WORDPRESS_URL ?? "").trim().replace(/\/+$/, "");
const SITE_HOSTS = new Set(["merithyre.ai", "www.merithyre.ai"]);
const WORDS_PER_MINUTE = 230;

if (!base) {
  console.log("cms:fetch: WORDPRESS_URL is not set, so the site builds from the content in git.");
  process.exit(0);
}

const cmsHost = new URL(base).host;
const problems = [];
const need = (ok, what) => {
  if (!ok) problems.push(what);
};

async function getJson(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "merithyre-site-build" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      if (attempt >= 4) throw new Error(`Could not download ${url}: ${e.message}`);
      await new Promise((r) => setTimeout(r, attempt * 3000));
    }
  }
}

console.log(`cms:fetch: downloading content from ${base}`);
const data = await getJson(`${base}/?rest_route=/merithyre/v1/export`);
// The website address set in WordPress (merithyre.ai, or the GitHub Pages link while testing).
const siteUrl = typeof data.siteUrl === "string" ? data.siteUrl.replace(/\/+$/, "") : "";
if (data?.version !== 1) throw new Error("Unexpected export format: update the MeritHyre CMS plugin.");

/* ---- Pictures ------------------------------------------------------------------------------ */

const outDir = join(root, "public/cms-media");
const staging = join(root, "public/cms-media.new");
rmSync(staging, { recursive: true, force: true });
mkdirSync(join(staging, "images"), { recursive: true });
mkdirSync(join(staging, "og"), { recursive: true });

const downloads = new Map();
const usedNames = new Set();

function nameFor(url) {
  const file = decodeURIComponent(new URL(url).pathname.split("/").pop() ?? "image");
  let name = file
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/-scaled$/, "")
    .replace(/-\d+x\d+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "image";
  let unique = name;
  for (let n = 2; usedNames.has(unique); n++) unique = `${name}-${n}`;
  usedNames.add(unique);
  return unique;
}

async function download(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "merithyre-site-build" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (attempt >= 3) throw new Error(`Could not download the image ${url}: ${e.message}`);
      await new Promise((r) => setTimeout(r, attempt * 2000));
    }
  }
}

/** A local WebP copy of a WordPress picture (at most maxWidth wide). */
async function localImage(url, maxWidth = 1440) {
  const abs = new URL(url, base).toString();
  if (!downloads.has(abs)) {
    downloads.set(
      abs,
      (async () => {
        const input = await download(abs);
        const name = nameFor(abs);
        const img = sharp(input, { animated: false }).rotate();
        const { data: out, info } = await img
          .resize({ width: maxWidth, withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer({ resolveWithObject: true });
        writeFileSync(join(staging, "images", `${name}.webp`), out);
        return { src: `/cms-media/images/${name}.webp`, width: info.width, height: info.height, name, input };
      })(),
    );
  }
  return downloads.get(abs);
}

/** 1200x630 JPG for link previews (LinkedIn and others skip WebP). */
async function shareImage(img) {
  const file = join(staging, "og", `${img.name}.jpg`);
  if (!existsSync(file)) {
    await sharp(img.input).rotate().resize(1200, 630, { fit: "cover", position: "attention" }).jpeg({ quality: 82, mozjpeg: true }).toFile(file);
  }
  return `/cms-media/og/${img.name}.jpg`;
}

/** Links to the live site, the website address set in WordPress, or WordPress itself become site paths. */
function link(href) {
  if (!href) return "";
  if (siteUrl && (href === siteUrl || href.startsWith(`${siteUrl}/`) || href.startsWith(`${siteUrl}#`) || href.startsWith(`${siteUrl}?`))) {
    return href.slice(siteUrl.length) || "/";
  }
  try {
    const u = new URL(href, base);
    if (/^(mailto|tel):/.test(href)) return href;
    if (SITE_HOSTS.has(u.host) || u.host === cmsHost) return u.pathname + u.search + u.hash;
    return href;
  } catch {
    return href;
  }
}

const words = (html) => html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
const clip = (text, max) => (text.length <= max ? text : text.slice(0, max - 1).replace(/\s+\S*$/, "") + "…");

/* ---- Website, Pricing, Testimonials --------------------------------------------------------- */

const { settings, pricing, testimonials } = data;
need(settings.contact.phone, "Website > Contact details: phone");
need(settings.contact.email, "Website > Contact details: email");
need(settings.leadPopup.title, "Website > Lead pop-up: title");
need(settings.leadPopup.button, "Website > Lead pop-up: button");
need(pricing.trialCredit >= 0, "Pricing > Free trial: credit");
for (const p of pricing.plans) {
  const where = `Pricing > ${p.id[0].toUpperCase()}${p.id.slice(1)}`;
  need(p.name, `${where}: plan name`);
  need(p.monthly > 0, `${where}: monthly price`);
  need(p.annual > 0, `${where}: annual price`);
  need(p.users > 0, `${where}: users included`);
  need(p.features.length, `${where}: features`);
}
need(pricing.enterprise.name && pricing.enterprise.from > 0, "Pricing > Enterprise: name and starting price");
need(testimonials.length, "Testimonials: at least one quote");

const cms = {
  _note: "Editable website content. In production this file is regenerated from WordPress on every publish (scripts/fetch-cms.mjs); edit content in WordPress, not here.",
  settings,
  pricing,
  testimonials,
};

/* ---- Blog posts ------------------------------------------------------------------------------ */

const posts = [];
for (const p of data.posts) {
  const where = `Blog post "${p.title || p.slug}"`;
  need(p.title, `${where}: title`);
  const { html, toc } = await cleanArticle(p.html, { link, image: (src) => localImage(src, 1440) });
  need(html.length > 50, `${where}: the post is empty`);
  let image = { src: "/og.png", width: 1200, height: 630, alt: p.title };
  let share = "/og.png";
  if (p.image?.url) {
    const cover = await localImage(p.image.url, 1600);
    image = { src: cover.src, width: cover.width, height: cover.height, alt: p.image.alt || p.title };
    share = await shareImage(cover);
  }
  const excerpt = p.excerpt || clip(textOf(parse(html)), 200);
  posts.push({
    slug: p.slug,
    title: p.title,
    seoTitle: p.seoTitle || p.title,
    description: clip(p.description || excerpt, 160),
    excerpt,
    date: p.date,
    modified: p.modified,
    category: p.category?.name ?? "Blog",
    categorySlug: p.category?.slug ?? "blog",
    image,
    shareImage: share,
    readingMinutes: Math.max(1, Math.ceil(words(html) / WORDS_PER_MINUTE)),
    toc,
    html,
  });
}
need(posts.length, "Blog: at least one published post");

/* ---- Legal pages ------------------------------------------------------------------------------ */

const legalFile = join(root, "src/content/legal.json");
const legal = JSON.parse(readFileSync(legalFile, "utf8"));
for (const slug of ["privacy-policy", "terms-of-service"]) {
  const page = data.pages.find((p) => p.slug === slug);
  if (!page) {
    console.warn(`cms:fetch: no published page "${slug}" in WordPress; keeping the copy in git.`);
    continue;
  }
  const { html, toc } = await cleanArticle(page.html, { link, image: (src) => localImage(src, 1440), fitTables: true, newTab: true });
  need(html.length > 50, `Page "${page.title}": the page is empty`);
  legal[slug] = {
    title: page.title,
    summary: page.summary || legal[slug]?.summary || "",
    description: clip(page.description || legal[slug]?.description || textOf(parse(html)), 160),
    updated: page.modified,
    toc,
    html,
  };
}

/* ---- Write ------------------------------------------------------------------------------------ */

if (problems.length) {
  rmSync(staging, { recursive: true, force: true });
  console.error("\ncms:fetch: the website was NOT updated. Please fix these in WordPress, then save again:\n");
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

const write = (file, value) => writeFileSync(join(root, file), JSON.stringify(value, null, 2) + "\n");
write("src/content/cms.json", cms);
write("src/content/blog/posts.json", posts);
write("src/content/legal.json", legal);
rmSync(outDir, { recursive: true, force: true });
const { renameSync } = await import("node:fs");
renameSync(staging, outDir);
console.log(`cms:fetch: ${posts.length} posts, ${Object.keys(legal).length} legal pages, ${downloads.size} images (exported ${data.generatedAt}).`);
