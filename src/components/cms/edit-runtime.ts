/*
 * Visual editor, the part that runs inside the website.
 *
 * Loaded by <EditBridge> only when the page is opened with ?mh-edit inside a frame on the
 * WordPress "Edit website" screen (an allowed origin, NEXT_PUBLIC_CMS_ORIGINS). It never saves
 * anything itself: it shows the draft the editor screen sends, lets people click and type, and
 * reports each change back to the editor screen, which saves it in WordPress.
 *
 * Markers (see editable.tsx): data-mh (text), data-mh-rich (text with *highlight* and line
 * breaks), data-mh-link (button/link { text, href }), data-mh-img (picture { src, alt }),
 * data-mh-list + data-mh-item (lists: move, copy, delete), data-mh-page (page settings).
 */

type Doc = Record<string, unknown>;
type Msg = { mh: 1; type: string; [k: string]: unknown };

const ORIGINS = (process.env.NEXT_PUBLIC_CMS_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean);
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

let doc: Doc = {};
let editable: string[] = [];
let ui: ShadowRoot;
let toolbar: HTMLDivElement;
let popover: HTMLDivElement;
let hoverItem: HTMLElement | null = null;
let applying = false;
const emTemplates = new WeakMap<Element, Node>();
const brTemplates = new WeakMap<Element, Node>();

/* ---------- paths ---------- */

function getAt(path: string): unknown {
  let v: unknown = doc;
  for (const k of path.split(".")) {
    if (v === null || typeof v !== "object") return undefined;
    v = (v as Record<string, unknown>)[k];
  }
  return v;
}

function setAt(path: string, value: unknown) {
  const keys = path.split(".");
  let v = doc as Record<string, unknown>;
  for (const k of keys.slice(0, -1)) {
    if (v[k] === null || typeof v[k] !== "object") v[k] = /^\d+$/.test(k) ? [] : {};
    v = v[k] as Record<string, unknown>;
  }
  v[keys[keys.length - 1]] = value;
}

const canEdit = (path: string) => editable.some((p) => p === "" || path === p || path.startsWith(`${p}.`));

function send(msg: Omit<Msg, "mh">) {
  for (const origin of ORIGINS) {
    try {
      window.parent.postMessage({ mh: 1, ...msg }, origin);
    } catch {
      /* a malformed origin in the build settings */
    }
  }
}

function change(path: string, value: unknown) {
  setAt(path, value);
  send({ type: "change", path, value });
}

/* ---------- text ---------- */

/** Text of a rich element as stored: *highlight* and \n for line breaks. */
function serialize(el: Element): string {
  if (!el.hasAttribute("data-mh-rich")) return el.textContent ?? "";
  let out = "";
  const walk = (node: Node) => {
    node.childNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE) out += n.textContent;
      else if (n instanceof Element) {
        if (n.tagName === "BR") out += "\n";
        else if (n.hasAttribute("data-mh-em")) out += `*${n.textContent ?? ""}*`;
        else if (n.tagName === "svg") return;
        else {
          if ((n.tagName === "DIV" || n.tagName === "P") && out && !out.endsWith("\n")) out += "\n";
          walk(n);
        }
      }
    });
  };
  walk(el);
  out = out.replace(/\*\*/g, "");
  // Soft line breaks are rendered as <br> + space; the space is not part of the text.
  return el.querySelector("[data-mh-soft]") ? out.replace(/\n /g, "\n") : out;
}

function setFirstText(node: Node, text: string) {
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  let first = true;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.parentElement?.closest("svg")) continue;
    n.textContent = first ? text : "";
    first = false;
  }
  if (first) node.appendChild(document.createTextNode(text));
}

function renderRich(el: Element, value: string) {
  if (!emTemplates.has(el)) {
    const t = el.querySelector("[data-mh-em]");
    if (t) emTemplates.set(el, t.cloneNode(true));
  }
  const template = emTemplates.get(el);
  if (!brTemplates.has(el)) {
    const b = el.querySelector("[data-mh-soft]");
    if (b) brTemplates.set(el, b.cloneNode(true));
  }
  const br = brTemplates.get(el);
  const frag = document.createDocumentFragment();
  value.split("\n").forEach((line, li) => {
    if (li > 0) {
      frag.appendChild(br ? br.cloneNode(true) : document.createElement("br"));
      if (br) frag.appendChild(document.createTextNode(" "));
    }
    line.split(/(\*[^*]+\*)/).forEach((part) => {
      if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
        const em = template ? template.cloneNode(true) : document.createElement("em");
        if (!template) (em as Element).setAttribute("data-mh-em", "");
        setFirstText(em, part.slice(1, -1));
        frag.appendChild(em);
      } else if (part) frag.appendChild(document.createTextNode(part));
    });
  });
  el.replaceChildren(frag);
}

function applyText(el: HTMLElement) {
  if (el.isContentEditable) return;
  let v = getAt(el.dataset.mh!);
  if (typeof v === "number") v = String(v);
  if (typeof v !== "string" || serialize(el) === v) return;
  if (el.hasAttribute("data-mh-rich")) renderRich(el, v);
  else el.textContent = v;
}

/* ---------- links and pictures ---------- */

function linkTextEl(el: HTMLElement): HTMLElement {
  return el.querySelector<HTMLElement>("[data-mh-link-text]") ?? el;
}

function applyLink(el: HTMLElement) {
  const v = getAt(el.dataset.mhLink!) as { text?: string; href?: string } | undefined;
  if (!v || typeof v !== "object") return;
  const t = linkTextEl(el);
  if (typeof v.text === "string" && t.textContent !== v.text) {
    if (t === el) setFirstText(el, v.text);
    else t.textContent = v.text;
  }
  if (typeof v.href === "string" && el instanceof HTMLAnchorElement) el.setAttribute("href", withBase(v.href));
}

const withBase = (src: string) => (BASE && src.startsWith("/") && !src.startsWith(`${BASE}/`) ? BASE + src : src);

function applyImg(el: HTMLElement) {
  const v = getAt(el.dataset.mhImg!) as { src?: string; alt?: string } | string | undefined;
  const src = typeof v === "string" ? v : v?.src;
  const img = el instanceof HTMLImageElement ? el : el.querySelector("img");
  if (!img || !src) return;
  const want = withBase(src);
  if (img.getAttribute("src") !== want) {
    img.removeAttribute("srcset");
    img.src = want;
  }
  if (typeof v === "object" && typeof v.alt === "string") img.alt = v.alt;
}

/* ---------- lists ---------- */

function listItems(list: Element): HTMLElement[] {
  return Array.from(list.querySelectorAll<HTMLElement>("[data-mh-item]")).filter((el) => el.parentElement?.closest("[data-mh-list]") === list);
}

const PATH_ATTRS = ["data-mh", "data-mh-link", "data-mh-img", "data-mh-list"];

/** After items move, rewrite the paths inside each item to its new position. */
function reindex(list: HTMLElement) {
  const path = list.dataset.mhList!;
  listItems(list).forEach((item, i) => {
    const old = item.dataset.mhItem;
    if (old === String(i)) return;
    const from = `${path}.${old}`;
    const to = `${path}.${i}`;
    for (const el of [item, ...Array.from(item.querySelectorAll("*"))]) {
      for (const a of PATH_ATTRS) {
        const v = el.getAttribute(a);
        if (v && (v === from || v.startsWith(`${from}.`))) el.setAttribute(a, to + v.slice(from.length));
      }
    }
    item.dataset.mhItem = String(i);
  });
}

function syncList(list: HTMLElement) {
  const arr = getAt(list.dataset.mhList!);
  if (!Array.isArray(arr)) return;
  const els = listItems(list);
  if (!els.length) return;
  while (els.length < arr.length) {
    const last = els[els.length - 1];
    const copy = last.cloneNode(true) as HTMLElement;
    last.after(copy);
    els.push(copy);
    // The copy still carries the last item's index; give it its own before the next copy.
    copy.dataset.mhItem = String(els.length - 2);
    reindexOne(list, copy, els.length - 2, els.length - 1);
  }
  while (els.length > arr.length) els.pop()!.remove();
}

function reindexOne(list: HTMLElement, item: HTMLElement, from: number, to: number) {
  const path = list.dataset.mhList!;
  const a = `${path}.${from}`;
  const b = `${path}.${to}`;
  for (const el of [item, ...Array.from(item.querySelectorAll("*"))]) {
    for (const attr of PATH_ATTRS) {
      const v = el.getAttribute(attr);
      if (v && (v === a || v.startsWith(`${a}.`))) el.setAttribute(attr, b + v.slice(a.length));
    }
  }
  item.dataset.mhItem = String(to);
}

function listOp(item: HTMLElement, op: "up" | "down" | "copy" | "delete") {
  const list = item.parentElement?.closest<HTMLElement>("[data-mh-list]");
  if (!list) return;
  const path = list.dataset.mhList!;
  const arr = getAt(path);
  if (!Array.isArray(arr)) return;
  const next = arr.slice();
  const els = listItems(list);
  const i = els.indexOf(item);
  if (op === "up" && i > 0) {
    [next[i - 1], next[i]] = [next[i], next[i - 1]];
    els[i - 1].before(item);
  } else if (op === "down" && i < els.length - 1) {
    [next[i], next[i + 1]] = [next[i + 1], next[i]];
    els[i + 1].after(item);
  } else if (op === "copy") {
    next.splice(i + 1, 0, structuredClone(next[i]));
    item.after(item.cloneNode(true));
  } else if (op === "delete") {
    if (next.length <= 1) {
      say("A list needs at least one item. Change this one instead.");
      return;
    }
    next.splice(i, 1);
    item.remove();
  } else return;
  reindex(list);
  change(path, next);
  hideToolbar();
  applyAll();
}

/* ---------- applying the draft ---------- */

function applyAll() {
  applying = true;
  try {
    const lists = Array.from(document.querySelectorAll<HTMLElement>("[data-mh-list]"));
    // Outer lists first, so copied items exist before their inner lists are synced.
    lists.sort((a, b) => (a.contains(b) ? -1 : b.contains(a) ? 1 : 0)).forEach(syncList);
    document.querySelectorAll<HTMLElement>("[data-mh]").forEach(applyText);
    document.querySelectorAll<HTMLElement>("[data-mh-link]").forEach(applyLink);
    document.querySelectorAll<HTMLElement>("[data-mh-img]").forEach(applyImg);
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("[data-mh],[data-mh-link],[data-mh-img],[data-mh-list]"))) {
      const p = el.dataset.mh ?? el.dataset.mhLink ?? el.dataset.mhImg ?? el.dataset.mhList!;
      el.toggleAttribute("data-mh-can", canEdit(p));
    }
  } finally {
    // Let the observer see our own changes first, then listen again.
    setTimeout(() => (applying = false), 0);
  }
}

/* ---------- editing text in place ---------- */

let editing: { el: HTMLElement; before: string; timer?: number } | null = null;

function startEditing(el: HTMLElement, x: number, y: number) {
  if (editing?.el === el) return;
  stopEditing();
  const before = serialize(el);
  try {
    el.contentEditable = "plaintext-only";
  } catch {
    el.contentEditable = "true";
  }
  if (el.contentEditable !== "plaintext-only") el.contentEditable = "true";
  el.spellcheck = true;
  editing = { el, before };
  el.focus();
  const doc2 = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  const range = document.createRange();
  const pos = doc2.caretPositionFromPoint?.(x, y);
  if (pos && el.contains(pos.offsetNode)) range.setStart(pos.offsetNode, pos.offset);
  else {
    const r = doc2.caretRangeFromPoint?.(x, y);
    if (r && el.contains(r.startContainer)) range.setStart(r.startContainer, r.startOffset);
    else range.selectNodeContents(el);
  }
  range.collapse(true);
  const sel = getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
  hideToolbar();
}

function commit() {
  if (!editing) return;
  const { el } = editing;
  const path = el.dataset.mh!;
  const value = serialize(el).replace(/\u00a0/g, " ");
  const old = getAt(path);
  if (typeof old === "number") {
    const n = Number(value.replace(/[^0-9.\-]/g, ""));
    if (value.trim() !== "" && Number.isFinite(n) && n !== old) change(path, n);
  } else if (value !== old) change(path, value);
}

function stopEditing(revert = false) {
  if (!editing) return;
  const { el, before, timer } = editing;
  clearTimeout(timer);
  if (revert) {
    if (el.hasAttribute("data-mh-rich")) renderRich(el, before);
    else el.textContent = before;
  }
  commit();
  el.removeAttribute("contenteditable");
  if (!el.hasAttribute("data-mh-rich") && el.children.length) el.textContent = el.textContent;
  editing = null;
  applyAll();
}

/* ---------- editor chrome (in a shadow root, so the site's styles can't touch it) ---------- */

const CHROME_CSS = `
  :host { all: initial; }
  * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  .bar { position: fixed; z-index: 2147483646; display: none; gap: 2px; padding: 3px; border-radius: 10px;
         background: #111214; box-shadow: 0 8px 24px rgba(0,0,0,.45); border: 1px solid rgba(255,255,255,.14); }
  .bar button { all: unset; cursor: pointer; color: #f2f2f2; font-size: 12.5px; padding: 6px 9px; border-radius: 7px; white-space: nowrap; }
  .bar button:hover { background: rgba(255,255,255,.12); }
  .bar button.danger:hover { background: #7f1d1d; }
  .bar .name { color: #9ca3af; font-size: 11.5px; padding: 6px 6px 6px 8px; }
  .pop { position: fixed; z-index: 2147483647; display: none; width: 340px; max-width: calc(100vw - 24px); padding: 16px;
         border-radius: 14px; background: #fff; color: #111; box-shadow: 0 20px 50px rgba(0,0,0,.45); }
  .pop h3 { margin: 0 0 12px; font-size: 15px; }
  .pop label { display: block; margin: 10px 0 4px; font-size: 12.5px; font-weight: 600; color: #333; }
  .pop input { width: 100%; box-sizing: border-box; padding: 8px 10px; font: inherit; font-size: 14px; border: 1px solid #c9ccd1; border-radius: 8px; background: #fff; color: #111; color-scheme: light; }
  .pop input::selection { background: #bdf3da; color: #111; }
  .pop input:focus { outline: 2px solid #34e39c; border-color: #1fae74; }
  .pop .hint { margin: 4px 0 0; font-size: 12px; color: #666; }
  .pop .row { display: flex; gap: 8px; justify-content: flex-end; margin-top: 14px; }
  .pop button { cursor: pointer; font-size: 13.5px; padding: 8px 14px; border-radius: 8px; border: 1px solid #c9ccd1; background: #fff; color: #111; font-family: inherit; }
  .pop button.primary { background: #111; color: #fff; border-color: #111; }
  .toast { position: fixed; z-index: 2147483647; left: 50%; bottom: 24px; transform: translateX(-50%); padding: 10px 16px;
           border-radius: 10px; background: #111214; color: #fff; font-size: 13.5px; box-shadow: 0 8px 24px rgba(0,0,0,.45); display: none; }
`;

const PAGE_CSS = `
  html[data-mh-editing] .reveal { opacity: 1 !important; transform: none !important; animation: none !important; }
  html[data-mh-editing] [data-mh][data-mh-can] { cursor: text; }
  html[data-mh-editing] [data-mh][data-mh-can]:hover { outline: 2px dashed rgba(52,227,156,.95); outline-offset: 4px; border-radius: 3px; }
  html[data-mh-editing] [data-mh-link][data-mh-can], html[data-mh-editing] [data-mh-img][data-mh-can] { cursor: pointer; }
  html[data-mh-editing] [data-mh-link][data-mh-can]:hover, html[data-mh-editing] [data-mh-img][data-mh-can]:hover
    { outline: 2px dashed rgba(246,183,78,.95); outline-offset: 4px; }
  html[data-mh-editing] [contenteditable] [data-mh-em], html[data-mh-editing] [contenteditable] [data-mh-em] * { display: inline !important; white-space: normal !important; }
  html[data-mh-editing] [contenteditable] { outline: 2px solid #34e39c !important; outline-offset: 4px; border-radius: 3px; cursor: text; }
  html[data-mh-editing] [data-mh-item-hover] { outline: 1px solid rgba(160,170,180,.7); outline-offset: 6px; border-radius: 6px; }
  html[data-mh-editing] [data-mh-flash] { outline: 3px solid #f6b74e !important; outline-offset: 6px; transition: outline-color .6s; }
`;

function el<T extends HTMLElement = HTMLElement>(tag: string, props: Record<string, unknown> = {}, ...kids: (Node | string)[]): T {
  const e = Object.assign(document.createElement(tag), props) as T;
  e.append(...kids);
  return e;
}

let toastTimer: number | undefined;
function say(text: string) {
  const t = ui.querySelector<HTMLDivElement>(".toast")!;
  t.textContent = text;
  t.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (t.style.display = "none"), 3200);
}

function buildChrome() {
  const host = document.createElement("div");
  host.id = "mh-editor-chrome";
  document.documentElement.appendChild(host);
  ui = host.attachShadow({ mode: "open" });
  ui.append(el("style", { textContent: CHROME_CSS }));
  toolbar = el<HTMLDivElement>("div", { className: "bar" });
  popover = el<HTMLDivElement>("div", { className: "pop" });
  ui.append(toolbar, popover, el("div", { className: "toast" }));
  toolbar.addEventListener("mouseleave", () => scheduleHide());
  toolbar.addEventListener("mouseenter", () => clearTimeout(hideTimer));
  document.head.append(el("style", { textContent: PAGE_CSS }));
  document.documentElement.setAttribute("data-mh-editing", "");
}

let hideTimer: number | undefined;
function scheduleHide() {
  clearTimeout(hideTimer);
  hideTimer = window.setTimeout(hideToolbar, 450);
}
function hideToolbar() {
  toolbar.style.display = "none";
  hoverItem?.removeAttribute("data-mh-item-hover");
  hoverItem = null;
}

function showToolbar(item: HTMLElement) {
  if (hoverItem === item && toolbar.style.display === "flex") return;
  hoverItem?.removeAttribute("data-mh-item-hover");
  hoverItem = item;
  item.setAttribute("data-mh-item-hover", "");
  const list = item.parentElement?.closest<HTMLElement>("[data-mh-list]");
  const els = list ? listItems(list) : [];
  const i = els.indexOf(item);
  const horizontal = els.length > 1 && Math.abs(els[0].getBoundingClientRect().top - els[1].getBoundingClientRect().top) < 8;
  const btn = (label: string, title: string, fn: () => void, cls = "") => {
    const b = el("button", { textContent: label, title, className: cls });
    b.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      fn();
    });
    return b;
  };
  const path = list ? `${list.dataset.mhList}.${i}` : "";
  toolbar.replaceChildren(
    el("span", { className: "name", textContent: `Item ${i + 1} of ${els.length}` }),
    ...(i > 0 ? [btn(horizontal ? "← Move" : "↑ Move", "Move earlier", () => listOp(item, "up"))] : []),
    ...(i < els.length - 1 ? [btn(horizontal ? "Move →" : "Move ↓", "Move later", () => listOp(item, "down"))] : []),
    btn("Copy", "Add a copy after this one, then change its text", () => listOp(item, "copy")),
    btn("Details", "See and change everything in this item", () => send({ type: "details", path })),
    btn("Delete", "Remove this item (Undo brings it back)", () => listOp(item, "delete"), "danger"),
  );
  toolbar.style.display = "flex";
  const r = item.getBoundingClientRect();
  const w = toolbar.offsetWidth;
  toolbar.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w))}px`;
  toolbar.style.top = `${Math.max(8, r.top - toolbar.offsetHeight - 8)}px`;
}

function openLinkPopover(a: HTMLElement) {
  const path = a.dataset.mhLink!;
  const v = (getAt(path) as { text?: string; href?: string }) ?? {};
  const textIn = el<HTMLInputElement>("input", { value: v.text ?? linkTextEl(a).textContent ?? "" });
  const hrefIn = el<HTMLInputElement>("input", { value: v.href ?? "" });
  hrefIn.setAttribute("list", "mh-pages");
  const save = el("button", { className: "primary", textContent: "Done" });
  const cancel = el("button", { textContent: "Cancel" });
  const visit = el("button", { textContent: "Open this page" });
  const close = () => (popover.style.display = "none");
  save.onclick = () => {
    const next = { ...v, text: textIn.value.trim() || v.text, href: hrefIn.value.trim() || v.href };
    change(path, next);
    applyLink(a);
    close();
  };
  cancel.onclick = close;
  visit.onclick = () => {
    close();
    send({ type: "navigate", href: new URL(hrefIn.value || "/", location.href).href });
  };
  for (const input of [textIn, hrefIn]) {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") save.click();
      if (e.key === "Escape") close();
    });
  }
  popover.replaceChildren(
    el("h3", { textContent: "Button" }),
    el("label", { textContent: "Text on the button" }),
    textIn,
    el("label", { textContent: "Where it goes" }),
    hrefIn,
    el("p", { className: "hint", textContent: "A page on this site like /pricing/, or a full web address like https://…" }),
    el("div", { className: "row" }, visit, cancel, save),
  );
  popover.style.display = "block";
  const r = a.getBoundingClientRect();
  const h = popover.offsetHeight;
  popover.style.left = `${Math.max(12, Math.min(window.innerWidth - popover.offsetWidth - 12, r.left))}px`;
  popover.style.top = `${r.bottom + 10 + h < window.innerHeight ? r.bottom + 10 : Math.max(12, r.top - h - 10)}px`;
  textIn.focus();
  textIn.select();
}

/* ---------- events ---------- */

function editableTarget<T extends HTMLElement>(target: EventTarget | null, attr: string): T | null {
  const t = target instanceof Element ? target.closest<T>(`[${attr}][data-mh-can]`) : null;
  return t;
}

function onClick(e: MouseEvent) {
  if (e.composedPath().some((n) => n instanceof Element && n.id === "mh-editor-chrome")) return;
  if (popover.style.display === "block") popover.style.display = "none";
  const t = e.target;
  const text = editableTarget<HTMLElement>(t, "data-mh");
  if (text) {
    e.preventDefault();
    e.stopPropagation();
    startEditing(text, e.clientX, e.clientY);
    return;
  }
  const link = editableTarget<HTMLElement>(t, "data-mh-link");
  if (link) {
    e.preventDefault();
    e.stopPropagation();
    stopEditing();
    openLinkPopover(link);
    return;
  }
  const img = editableTarget<HTMLElement>(t, "data-mh-img");
  if (img) {
    e.preventDefault();
    e.stopPropagation();
    stopEditing();
    send({ type: "pickImage", path: img.dataset.mhImg });
    return;
  }
  if (editing && !editing.el.contains(t as Node)) stopEditing();
  const a = t instanceof Element ? t.closest("a[href]") : null;
  if (a) {
    e.preventDefault();
    e.stopPropagation();
    const href = (a as HTMLAnchorElement).href;
    if (href.startsWith("http") && new URL(href).origin === location.origin) send({ type: "navigate", href });
    else say("Links to other sites don't open while editing.");
  }
}

function onKey(e: KeyboardEvent) {
  if (editing) {
    if (e.key === "Escape") {
      e.preventDefault();
      stopEditing(true);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (e.shiftKey && editing.el.hasAttribute("data-mh-rich")) document.execCommand("insertLineBreak");
      else stopEditing();
    }
    return;
  }
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === "z") {
    e.preventDefault();
    send({ type: e.shiftKey ? "redo" : "undo" });
  } else if (mod && e.key.toLowerCase() === "y") {
    e.preventDefault();
    send({ type: "redo" });
  } else if (mod && e.key.toLowerCase() === "s") {
    e.preventDefault();
    send({ type: "save" });
  }
}

function onInput() {
  if (!editing) return;
  clearTimeout(editing.timer);
  editing.timer = window.setTimeout(commit, 500);
}

function onPaste(e: ClipboardEvent) {
  if (!editing) return;
  e.preventDefault();
  let t = e.clipboardData?.getData("text/plain") ?? "";
  if (!editing.el.hasAttribute("data-mh-rich")) t = t.replace(/\s*\n\s*/g, " ");
  document.execCommand("insertText", false, t);
}

function onOver(e: MouseEvent) {
  if (editing) return;
  const item = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-mh-item]") : null;
  const list = item?.parentElement?.closest<HTMLElement>("[data-mh-list]");
  if (item && list && list.hasAttribute("data-mh-can")) {
    clearTimeout(hideTimer);
    showToolbar(item);
  } else if (hoverItem) scheduleHide();
}

function pageInfo() {
  const page = document.querySelector<HTMLElement>("[data-mh-page]")?.dataset.mhPage ?? null;
  return { type: "page", page, url: location.href.replace(/[?&]mh-edit(=[^&#]*)?/, ""), title: document.title };
}

function onMessage(e: MessageEvent) {
  if (e.source !== window.parent || !ORIGINS.includes(e.origin)) return;
  const m = e.data as Msg;
  if (!m || m.mh !== 1) return;
  if (m.type === "init" || m.type === "doc") {
    doc = (m.doc as Doc) ?? {};
    if (Array.isArray(m.editable)) editable = m.editable as string[];
    if (editing && m.type === "doc") stopEditing();
    applyAll();
  } else if (m.type === "show") {
    const target = document.querySelector<HTMLElement>(`[data-mh="${m.path}"],[data-mh-link="${m.path}"],[data-mh-list="${m.path}"]`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.setAttribute("data-mh-flash", "");
      setTimeout(() => target.removeAttribute("data-mh-flash"), 1400);
    }
  }
}

export function start() {
  if (!ORIGINS.length || document.documentElement.hasAttribute("data-mh-editing")) return;
  buildChrome();
  addEventListener("message", onMessage);
  document.addEventListener("click", onClick, true);
  document.addEventListener("keydown", onKey, true);
  document.addEventListener("input", onInput, true);
  document.addEventListener("paste", onPaste, true);
  document.addEventListener("mouseover", onOver, true);
  document.addEventListener("submit", (e) => e.preventDefault(), true);
  document.documentElement.addEventListener("mouseleave", () => hoverItem && scheduleHide());
  addEventListener("scroll", () => hoverItem && toolbar.style.display === "flex" && showToolbar(hoverItem), { passive: true });

  let lastUrl = location.href;
  let pending: number | undefined;
  new MutationObserver(() => {
    if (applying) return;
    clearTimeout(pending);
    pending = window.setTimeout(() => {
      applyAll();
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        send(pageInfo());
      }
    }, 120);
  }).observe(document.body, { childList: true, subtree: true });

  send({ ...pageInfo(), type: "ready" });
}
