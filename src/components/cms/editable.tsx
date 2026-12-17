import { Fragment, type ElementType, type ReactNode } from "react";
import { cms } from "@/content/cms";
import { Swash } from "@/components/ui/swash";

/*
 * Click-to-edit content.
 *
 * Every piece of copy the team can change lives in src/content/cms.json, and the element
 * that shows it carries a marker (data-mh="<path>"). In the WordPress "Edit website" screen the
 * site loads with ?mh-edit inside a frame, and src/components/cms/edit-runtime.ts turns those
 * markers into click-to-edit text, buttons, pictures and lists. Normal visitors only get the
 * extra attributes.
 *
 * Paths are dot paths into cms.json, e.g. "pages.home.hero.title" or "pages.home.stats.2.label".
 * A missing path fails the build, so a typo can't ship a blank heading.
 */

export function get<T = unknown>(path: string): T {
  let v: unknown = cms;
  for (const key of path.split(".")) {
    if (v === null || typeof v !== "object" || !(key in (v as Record<string, unknown>))) {
      throw new Error(`cms.json has no "${path}"`);
    }
    v = (v as Record<string, unknown>)[key];
  }
  return v as T;
}

export const text = (path: string) => get<string>(path);

/** True when cms.json has a (non-empty) value at path. */
export function has(path: string): boolean {
  try {
    const v = get(path);
    return v !== "" && v !== null && v !== undefined;
  } catch {
    return false;
  }
}

/** Marker props, for elements that are not rendered with the components below. */
export const edText = (path: string) => ({ "data-mh": path });
export const edRich = (path: string) => ({ "data-mh": path, "data-mh-rich": "" });
export const edList = (path: string) => ({ "data-mh-list": path });
export const edItem = (i: number) => ({ "data-mh-item": String(i) });
export const edLink = (path: string) => ({ "data-mh-link": path });

export type ContentLink = { text: string; href: string };

/** Props for <ButtonLink>/<a> from a { text, href } entry: href, label and the editor marker. */
export function link(path: string) {
  const l = get<ContentLink>(path);
  return { href: l.href, children: l.text, edit: path };
}

/**
 * Light formatting the team can use: *words between stars* get the highlight (the hand-drawn
 * underline by default), and a new line becomes a line break.
 */
export function Rich({ value, em, soft }: { value: string; em?: (t: string) => ReactNode; soft?: boolean }) {
  const lines = value.split("\n");
  return (
    <>
      {lines.map((line, li) => (
        <Fragment key={li}>
          {li > 0 &&
            (soft ? (
              // Line break from the sm breakpoint up; one flowing line on phones.
              <>
                <br className="hidden sm:inline" data-mh-soft="" />{" "}
              </>
            ) : (
              <br />
            ))}
          {line.split(/(\*[^*]+\*)/).map((part, pi) =>
            part.length > 2 && part.startsWith("*") && part.endsWith("*") ? (
              <span key={pi} data-mh-em="">
                {em ? em(part.slice(1, -1)) : <Swash>{part.slice(1, -1)}</Swash>}
              </span>
            ) : (
              part
            ),
          )}
        </Fragment>
      ))}
    </>
  );
}

type TextProps = {
  path: string;
  as?: ElementType;
  /** Allow *highlight* and line breaks. */
  rich?: boolean;
  em?: (t: string) => ReactNode;
  /** With rich: new lines only break from the sm breakpoint up. */
  soft?: boolean;
  className?: string;
  id?: string;
};

/** One editable piece of text. */
export function Text({ path, as: Tag = "span", rich, em, soft, ...rest }: TextProps) {
  const value = text(path);
  return (
    <Tag {...rest} {...(rich ? edRich(path) : edText(path))}>
      {rich ? <Rich value={value} em={em} soft={soft} /> : value}
    </Tag>
  );
}

/** Items of an editable list with their paths: items("pages.home.stats").map(([s, i, p]) => …). */
export function items<T>(path: string): [T, number, string][] {
  return get<T[]>(path).map((item, i) => [item, i, `${path}.${i}`]);
}

/** Marks the page a template shows, so the editor knows which page settings to offer. */
export function EditPage({ path }: { path: string }) {
  return <meta data-mh-page={path} />;
}
