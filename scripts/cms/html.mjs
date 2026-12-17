// HTML helpers shared by the CMS scripts:
// - toBlocks():      the site's article HTML -> WordPress block markup (for the starter import)
// - cleanArticle():  WordPress post HTML -> the site's article HTML (for every build)
import { parse } from "node-html-parser";

const ELEMENT = 1;
const TEXT = 3;

/** Heading text -> anchor id ("What's new?" -> "whats-new"). */
export function slugify(text) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’‘]/g, "")
    .replace(/&amp;/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const decode = (s) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;|&apos;/g, "'")
    .replace(/&#8217;/g, "’")
    .replace(/&#8216;/g, "‘")
    .replace(/&#8220;/g, "“")
    .replace(/&#8221;/g, "”")
    .replace(/&#8211;/g, "–")
    .replace(/&#8212;/g, "—")
    .replace(/&#8230;/g, "…");

export const textOf = (node) => decode(node.textContent ?? node.text ?? "").replace(/\s+/g, " ").trim();
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s) => esc(s).replace(/"/g, "&quot;");
const children = (n) => n.childNodes.filter((c) => c.nodeType === ELEMENT || (c.nodeType === TEXT && c.rawText.trim()));

/* ------------------------------------------------------------------------------------------ */
/* Site HTML -> WordPress blocks                                                               */
/* ------------------------------------------------------------------------------------------ */

const block = (name, attrs, html) =>
  `<!-- wp:${name}${attrs && Object.keys(attrs).length ? " " + JSON.stringify(attrs) : ""} -->\n${html}\n<!-- /wp:${name} -->`;

/** Inline HTML of a paragraph, list item or table cell (only strong, em, a, br survive). */
function inline(node) {
  return node.childNodes
    .map((c) => {
      if (c.nodeType === TEXT) return c.rawText;
      if (c.nodeType !== ELEMENT) return "";
      const tag = c.rawTagName.toLowerCase();
      if (tag === "br") return "<br>";
      if (tag === "strong" || tag === "b") return `<strong>${inline(c)}</strong>`;
      if (tag === "em" || tag === "i") return `<em>${inline(c)}</em>`;
      if (tag === "a") return `<a href="${escAttr(decode(c.getAttribute("href") ?? ""))}">${inline(c)}</a>`;
      if (tag === "p") return inline(c); // paragraphs inside cells are joined with <br> below
      return inline(c);
    })
    .join("");
}

function cell(td) {
  const ps = td.childNodes.filter((c) => c.nodeType === ELEMENT && c.rawTagName.toLowerCase() === "p");
  if (ps.length > 1) return ps.map(inline).join("<br>");
  return inline(td).trim();
}

function tableBlock(table) {
  const section = (tag) => {
    const el = table.querySelector(tag);
    if (!el) return "";
    const rows = el
      .querySelectorAll("tr")
      .map((tr) => `<tr>${tr.childNodes.filter((c) => c.nodeType === ELEMENT).map((c) => { const t = c.rawTagName.toLowerCase(); return `<${t}>${cell(c)}</${t}>`; }).join("")}</tr>`)
      .join("");
    return `<${tag}>${rows}</${tag}>`;
  };
  const html = `<figure class="wp-block-table"><table class="has-fixed-layout">${section("thead")}${section("tbody")}</table></figure>`;
  return block("table", null, html);
}

function listBlock(list) {
  const ordered = list.rawTagName.toLowerCase() === "ol";
  const extra = (list.getAttribute("class") ?? "").split(/\s+/).filter((c) => c && c !== "wp-block-list");
  const attrs = {};
  if (ordered) attrs.ordered = true;
  if (extra.length) attrs.className = extra.join(" ");
  const tag = ordered ? "ol" : "ul";
  const items = list
    .querySelectorAll(":scope > li")
    .map((li) => block("list-item", null, `<li>${inline(li).trim()}</li>`))
    .join("");
  return block("list", attrs, `<${tag} class="${["wp-block-list", ...extra].join(" ")}">${items}</${tag}>`);
}

function imageBlock(img, image) {
  const alt = decode(img.getAttribute("alt") ?? "");
  const { id, url } = image(img.getAttribute("src"), alt);
  return block(
    "image",
    { id: "__ID__", sizeSlug: "full", linkDestination: "none" },
    `<figure class="wp-block-image size-full"><img src="${url}" alt="${escAttr(alt)}" class="wp-image-${id}"/></figure>`,
  ).replace('"__ID__"', id);
}

/**
 * The site's article HTML (h2-h4, p, ul/ol, tables in div.table-scroll, figure>img, blockquote)
 * as WordPress block markup. image(src, alt) returns {id, url} placeholders for each picture.
 */
export function toBlocks(html, image) {
  const root = parse(html);
  const out = [];
  for (const el of children(root)) {
    if (el.nodeType === TEXT) {
      out.push(block("paragraph", null, `<p>${el.rawText.trim()}</p>`));
      continue;
    }
    const tag = el.rawTagName.toLowerCase();
    if (tag === "p" && el.querySelector("img")) {
      // A picture inside a paragraph: the text, then the picture as its own block.
      const imgs = el.querySelectorAll("img");
      for (const img of imgs) img.remove();
      if (inline(el).trim()) out.push(block("paragraph", null, `<p>${inline(el).trim()}</p>`));
      for (const img of imgs) out.push(imageBlock(img, image));
    } else if (tag === "p") out.push(block("paragraph", null, `<p>${inline(el).trim()}</p>`));
    else if (/^h[2-4]$/.test(tag)) {
      const level = Number(tag[1]);
      const id = el.getAttribute("id");
      out.push(block("heading", level === 2 ? null : { level }, `<${tag} class="wp-block-heading"${id ? ` id="${escAttr(id)}"` : ""}>${inline(el).trim()}</${tag}>`));
    } else if (tag === "ul" || tag === "ol") out.push(listBlock(el));
    else if (tag === "div" && el.querySelector("table")) out.push(tableBlock(el.querySelector("table")));
    else if (tag === "table") out.push(tableBlock(el));
    else if (tag === "figure" && el.querySelector("img")) out.push(imageBlock(el.querySelector("img"), image));
    else if (tag === "blockquote") {
      const ps = el.querySelectorAll("p");
      const inner = (ps.length ? ps : [el]).map((p) => block("paragraph", null, `<p>${inline(p).trim()}</p>`)).join("\n\n");
      out.push(block("quote", null, `<blockquote class="wp-block-quote">${inner}</blockquote>`));
    } else if (tag === "hr") out.push(block("separator", null, '<hr class="wp-block-separator has-alpha-channel-opacity"/>'));
    else throw new Error(`toBlocks: unsupported top-level <${tag}>`);
  }
  return out.join("\n\n");
}

/* ------------------------------------------------------------------------------------------ */
/* WordPress HTML -> site article HTML                                                          */
/* ------------------------------------------------------------------------------------------ */

const KEEP = new Set(["p", "h2", "h3", "h4", "ul", "ol", "li", "strong", "em", "a", "br", "blockquote", "table", "thead", "tbody", "tr", "th", "td", "figure", "img", "figcaption", "hr", "code"]);
const RENAME = { b: "strong", i: "em", h1: "h2", h5: "h4", h6: "h4" };
const DROP = new Set(["script", "style", "iframe", "svg", "noscript", "form", "input", "button", "object", "embed", "video", "audio"]);

/**
 * Clean WordPress HTML into the site's article markup.
 * opts.link(href) rewrites links; opts.image(src) returns {src, width, height} for a local copy;
 * opts.fitTables makes tables fit the column and opts.newTab opens other sites in a new tab
 * (legal pages). Returns { html, toc }.
 */
export async function cleanArticle(html, opts) {
  const root = parse(html, { comment: false });
  const images = [];

  function walk(node) {
    if (node.nodeType === TEXT) return node.rawText;
    if (node.nodeType !== ELEMENT) return "";
    let tag = node.rawTagName?.toLowerCase();
    if (!tag) return node.childNodes.map(walk).join("");
    if (DROP.has(tag)) return "";
    tag = RENAME[tag] ?? tag;
    const kids = () => node.childNodes.map(walk).join("");

    if (tag === "figure" && node.querySelector("table")) {
      return `<div class="table-scroll${opts.fitTables ? " fit" : ""}">${walk(node.querySelector("table"))}</div>`;
    }
    if (tag === "table") {
      // Tables without a header row get the first row as header when it is all <th>.
      const inner = node.childNodes.map(walk).join("");
      if (node.parentNode?.rawTagName?.toLowerCase() !== "figure" && !/^<div/.test(inner)) {
        return `<div class="table-scroll${opts.fitTables ? " fit" : ""}"><table>${inner}</table></div>`;
      }
      return `<table>${inner}</table>`;
    }
    if (tag === "td" || tag === "th") return `<${tag}>${kids().trim()}</${tag}>`;
    if (tag === "img") {
      const src = node.getAttribute("src");
      if (!src) return "";
      const token = `%%IMG${images.length}%%`;
      images.push({ src, alt: decode(node.getAttribute("alt") ?? "") });
      return token;
    }
    if (tag === "figure") {
      const img = node.querySelector("img");
      if (!img) return kids();
      const cap = node.querySelector("figcaption");
      return `<figure>${walk(img)}${cap ? `<figcaption>${cap.childNodes.map(walk).join("").trim()}</figcaption>` : ""}</figure>`;
    }
    if (tag === "a") {
      const href = opts.link(decode(node.getAttribute("href") ?? ""));
      if (!href) return kids();
      const external = opts.newTab && /^https?:/.test(href);
      return `<a href="${escAttr(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${kids()}</a>`;
    }
    if (tag === "ul" || tag === "ol") {
      const cls = (node.getAttribute("class") ?? "").split(/\s+/).includes("contact-list") ? ' class="contact-list"' : "";
      return `<${tag}${cls}>${kids()}</${tag}>`;
    }
    if (tag === "h2" && node.getAttribute("id")) return `<h2 id="${escAttr(node.getAttribute("id"))}">${kids()}</h2>`;
    if (tag === "br" || tag === "hr") return `<${tag}>`;
    if (!KEEP.has(tag)) return kids();
    return `<${tag}>${kids()}</${tag}>`;
  }

  let out = root.childNodes.map(walk).join("\n");

  // Pictures: local copies with their real size.
  for (let i = 0; i < images.length; i++) {
    const local = await opts.image(images[i].src);
    const tag = local
      ? `<img src="${escAttr(local.src)}" alt="${escAttr(images[i].alt)}" width="${local.width}" height="${local.height}" loading="lazy" decoding="async">`
      : "";
    out = out.replace(`%%IMG${i}%%`, tag);
  }

  // Tidy: no empty paragraphs, images directly in paragraphs become figures, one block per line.
  out = out
    .replace(/<p>\s*(<img [^>]+>)\s*<\/p>/g, "<figure>$1</figure>")
    .replace(/<p>(\s|&nbsp;|<br>)*<\/p>/g, "")
    .replace(/<figure><\/figure>/g, "")
    .replace(/<td><p>([\s\S]*?)<\/p><\/td>/g, "<td>$1</td>")
    .replace(/\n{2,}/g, "\n")
    .trim();

  // Heading anchors and the table of contents.
  const doc = parse(out);
  const used = new Set();
  const toc = [];
  for (const h of doc.querySelectorAll("h2")) {
    const text = textOf(h);
    // Keep an anchor the editor set (Advanced > HTML anchor), otherwise derive it from the text.
    const base = h.getAttribute("id") || slugify(text) || "section";
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    h.setAttribute("id", id);
    toc.push({ id, text });
  }
  return { html: doc.toString(), toc };
}
