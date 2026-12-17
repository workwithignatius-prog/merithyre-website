// npm run cms:plugin
//
// Packs the WordPress plugin (wordpress/merithyre-cms) into dist/merithyre-cms.zip, with:
// - defaults.json:          the website content the "Edit website" screen starts from (src/content/cms.json)
// - starter/content.json:   every blog post and legal page as WordPress blocks
// - starter/images/:        their cover and inline images
// so a fresh WordPress gets today's site content with one click (Tools > Import website content).
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { toBlocks } from "./html.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const work = join(root, "dist/plugin-build/merithyre-cms");
rmSync(join(root, "dist/plugin-build"), { recursive: true, force: true });
mkdirSync(join(work, "starter/images"), { recursive: true });
cpSync(join(root, "wordpress/merithyre-cms"), work, { recursive: true });

const cms = read("src/content/cms.json");
delete cms._note;
writeFileSync(join(work, "defaults.json"), JSON.stringify(cms, null, 2));

const images = {};
/** Register a picture for the import and return the placeholders the plugin swaps for the upload. */
function image(src, alt, title = "") {
  const file = join(root, "public", src);
  if (!existsSync(file)) throw new Error(`Image not found: public${src}`);
  const name = basename(src);
  if (!images[src]) {
    if (Object.values(images).some((i) => i.file === `images/${name}`)) throw new Error(`Two images named ${name}`);
    cpSync(file, join(work, "starter/images", name));
    images[src] = { file: `images/${name}`, alt, title };
  }
  return { id: `%%MH_IMG_ID:${src}%%`, url: `%%MH_IMG_URL:${src}%%` };
}

const posts = read("src/content/blog/posts.json").map((p) => {
  image(p.image.src, p.image.alt, p.title);
  return {
    slug: p.slug,
    title: p.title,
    date: p.date,
    modified: p.modified,
    excerpt: p.excerpt,
    seoTitle: p.seoTitle === p.title ? "" : p.seoTitle,
    description: p.description,
    category: { name: p.category, slug: p.categorySlug },
    cover: p.image.src,
    content: toBlocks(p.html, (src, alt) => image(src, alt)),
  };
});

const legal = read("src/content/legal.json");
const pages = Object.entries(legal).map(([slug, p]) => ({
  slug,
  title: p.title,
  summary: p.summary,
  description: p.description,
  modified: p.updated,
  content: toBlocks(p.html, (src, alt) => image(src, alt)),
}));

writeFileSync(join(work, "starter/content.json"), JSON.stringify({ posts, pages, images }));

const zip = join(root, "dist/merithyre-cms.zip");
rmSync(zip, { force: true });
execSync(`cd "${dirname(work)}" && zip -qr -X "${zip}" merithyre-cms`);
const mb = (readFileSync(zip).length / 1e6).toFixed(1);
console.log(`dist/merithyre-cms.zip (${mb} MB): ${posts.length} posts, ${pages.length} pages, ${Object.keys(images).length} images`);
