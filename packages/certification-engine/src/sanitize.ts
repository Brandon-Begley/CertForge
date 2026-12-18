/**
 * Markdown safety for pack content and user notes.
 *
 * Two layers: packs are rejected at validation time if they contain raw HTML outside a tiny allowlist or
 * script-capable URLs, and everything is sanitized again when rendered (defense in depth).
 */
import { Marked } from "marked";
import sanitizeHtml from "sanitize-html";

const ALLOWED_INLINE_TAGS = new Set(["br", "kbd", "sub", "sup", "abbr"]);

/** Returns a description of the first unsafe construct, or null when the Markdown is acceptable. */
export function findUnsafeMarkdown(markdown: string): string | null {
  // Strip fenced and inline code first: HTML inside code is displayed literally, which is fine.
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, "").replace(/~~~[\s\S]*?~~~/g, "").replace(/`[^`\n]*`/g, "");
  const tag = /<\/?([A-Za-z][A-Za-z0-9-]*)\b[^>]*>/g;
  let m: RegExpExecArray | null;
  while ((m = tag.exec(withoutCode))) {
    const name = m[1]!.toLowerCase();
    if (!ALLOWED_INLINE_TAGS.has(name) || /\son\w+\s*=|style\s*=/i.test(m[0])) return `raw HTML <${name}> is not allowed`;
  }
  if (/<!--/.test(withoutCode)) return "HTML comments are not allowed";
  if (/\]\(\s*<?\s*(javascript|vbscript|data|file):/i.test(withoutCode)) return "script or data URL in a link";
  if (/^\s*\[[^\]]+\]:\s*<?\s*(javascript|vbscript|data|file):/im.test(withoutCode)) return "script or data URL in a link reference";
  return null;
}

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "h1", "h2", "h3", "h4", "h5", "h6", "p", "br", "hr", "blockquote", "pre", "code", "kbd", "sub", "sup", "abbr",
    "strong", "em", "del", "ul", "ol", "li", "a", "img", "table", "thead", "tbody", "tr", "th", "td", "span",
  ],
  allowedAttributes: {
    a: ["href", "title"],
    img: ["src", "alt", "title"],
    code: ["class"],
    span: ["class"],
    th: ["align"],
    td: ["align"],
    abbr: ["title"],
  },
  allowedClasses: { code: [/^language-[a-z0-9+#-]+$/], span: [/^hl-[a-z-]+$/] },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: { img: ["https"] },
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: { ...attribs, rel: "noopener noreferrer nofollow", ...(attribs.href?.startsWith("http") ? { target: "_blank" } : {}) },
    }),
  },
};

const marked = new Marked({ gfm: true, breaks: false, async: false });

/**
 * Render Markdown to sanitized HTML. Relative image paths are rewritten with `resolveAsset`
 * (e.g. to an authenticated asset route) or dropped when no resolver is given.
 */
export function renderMarkdown(markdown: string, resolveAsset?: (path: string) => string | null): string {
  const html = marked.parse(markdown) as string;
  return sanitizeHtml(html, {
    ...SANITIZE_OPTIONS,
    allowedAttributes: { ...SANITIZE_OPTIONS.allowedAttributes, a: ["href", "title", "rel", "target"] },
    transformTags: {
      ...SANITIZE_OPTIONS.transformTags,
      img: (tagName, attribs) => {
        const src = attribs.src ?? "";
        if (/^https:\/\//i.test(src)) return { tagName, attribs };
        const resolved = resolveAsset ? resolveAsset(src) : null;
        return resolved ? { tagName, attribs: { ...attribs, src: resolved } } : { tagName: "span", attribs: {}, text: attribs.alt ?? "" };
      },
    },
    allowedSchemesByTag: { img: ["https", "http"] },
  });
}
