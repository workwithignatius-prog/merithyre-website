// npm run cms:fetch
//
// Downloads the published content from WordPress (the MeritHyre CMS plugin's export) and writes
// the files the site is built from:
//   src/content/cms.json          everything changed on the "Edit website" screen (text, buttons,
//                                 pictures, lists, prices, settings)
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
if (data?.version !== 2) throw new Error("Unexpected export format: update the MeritHyre CMS plugin to the version in this repository (npm run cms:plugin).");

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

/* ---- "Edit website" content ------------------------------------------------------------------ */

// WordPress's values on top of the snapshot in git: objects merge key by key, lists and values
// from WordPress win, and anything the site has that WordPress doesn't know yet (a field added in
// the code since the plugin was last updated) keeps the snapshot's value. A value of the wrong
// kind (text where a list belongs) is reported instead of breaking the build.
const kind = (v) => (Array.isArray(v) ? "list" : v === null ? "empty" : typeof v);
function mergeContent(base, over, path) {
  if (over === undefined) return base;
  if (kind(base) !== kind(over) && !(kind(base) === "number" && over === "")) {
    problems.push(`Edit website: "${path}" should be a ${kind(base)}, not a ${kind(over)}`);
    return base;
  }
  if (kind(base) === "list") {
    // Fields WordPress doesn't have yet come from the same item in the snapshot (or the first one).
    const shape = base.find((x) => kind(x) === "object");
    return shape ? over.map((item, i) => mergeContent(kind(base[i]) === "object" ? base[i] : shape, item, `${path}.${i}`)) : over;
  }
  if (kind(base) === "object") {
    const out = {};
    for (const k of Object.keys(base)) out[k] = mergeContent(base[k], over[k], path ? `${path}.${k}` : k);
    return out;
  }
  return over;
}

const snapshot = JSON.parse(readFileSync(join(root, "src/content/cms.json"), "utf8"));
need(data.content && typeof data.content === "object", "Edit website: WordPress sent no website content (update the MeritHyre CMS plugin)");
const cms = mergeContent(snapshot, data.content ?? {}, "");

const { settings, pricing, testimonials } = cms;
need(settings.contact.phone, "Site settings > Contact details: phone");
need(settings.contact.email, "Site settings > Contact details: email");
need(settings.leadPopup.title, "Site settings > Pop-up: heading");
need(settings.leadPopup.button, "Site settings > Pop-up: button");
need(pricing.trialCredit >= 0, "Pricing page > Free trial: credit");
for (const p of pricing.plans) {
  const where = `Pricing page > ${p.name || p.id} plan`;
  need(p.name, `${where}: name`);
  need(p.monthly > 0, `${where}: monthly price`);
  need(p.annual > 0, `${where}: yearly price`);
  need(p.users > 0, `${where}: recruiters included`);
  need(p.features.length, `${where}: what it includes`);
}
need(pricing.enterprise.name && pricing.enterprise.from > 0, "Pricing page > Enterprise: name and starting price");
need(testimonials.length, "Customer quotes: at least one");

// Pictures chosen in the editor come from WordPress: copy each one into the site as WebP.
const isCmsUpload = (v) => {
  if (typeof v !== "string" || !v) return false;
  try {
    const u = new URL(v, base);
    return u.host === cmsHost && u.pathname.includes("/wp-content/uploads/");
  } catch {
    return false;
  }
};
async function localizeImages(v) {
  if (Array.isArray(v)) return Promise.all(v.map(localizeImages));
  if (v && typeof v === "object") {
    const out = {};
    for (const [k, x] of Object.entries(v)) out[k] = await localizeImages(x);
    if (isCmsUpload(v.src)) {
      const img = await localImage(v.src, 1600);
      Object.assign(out, { src: img.src, ...("width" in v ? { width: img.width } : {}), ...("height" in v ? { height: img.height } : {}) });
    }
    return out;
  }
  if (isCmsUpload(v)) return (await localImage(v, 1600)).src;
  return v;
}
Object.assign(cms, await localizeImages(cms));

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
