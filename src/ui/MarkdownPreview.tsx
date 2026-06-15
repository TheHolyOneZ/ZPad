import { useEffect, useMemo, useRef, useState } from "react";
import { Marked } from "marked";
import hljs from "highlight.js/lib/common";
import DOMPurify from "dompurify";
import markedFootnote from "marked-footnote";
import markedAlert from "marked-alert";
import markedKatex from "marked-katex-extension";
import * as nodeEmoji from "node-emoji";
import "katex/dist/katex.min.css";
import { openUrl } from "@tauri-apps/plugin-opener";

interface MarkdownPreviewProps {

  content: string;

  title?: string;

  fontSize?: number;

  compact?: boolean;
}


function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function slugify(text: string, used: Map<string, number>): string {
  const base =
    text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/^-+|-+$/g, "") || "section";
  const seen = used.get(base) ?? 0;
  used.set(base, seen + 1);
  return seen === 0 ? base : `${base}-${seen}`;
}


interface Frontmatter {
  data: Record<string, string | string[]>;
  body: string;
}

function splitFrontmatter(src: string): Frontmatter {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src);
  if (!m) return { data: {}, body: src };
  const data: Record<string, string | string[]> = {};
  let lastKey: string | null = null;
  for (const raw of m[1].split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const listItem = raw.match(/^\s+-\s+(.*)$/);
    if (listItem && lastKey) {
      const cur = data[lastKey];
      if (Array.isArray(cur)) cur.push(listItem[1].trim());
      else data[lastKey] = [listItem[1].trim()];
      continue;
    }
    const kv = raw.match(/^([\w-]+)\s*:\s*(.*)$/);
    if (kv) {
      lastKey = kv[1];
      const val = kv[2].trim();
      data[lastKey] = val === "" ? [] : val.replace(/^["'](.*)["']$/, "$1");
    }
  }
  return { data, body: src.slice(m[0].length) };
}


const highlightExt = {
  name: "highlight",
  level: "inline" as const,
  start(src: string) {
    const i = src.indexOf("==");
    return i === -1 ? undefined : i;
  },
  tokenizer(this: any, src: string) {
    const m = /^==([^=\n]+?)==/.exec(src);
    if (!m) return;
    return {
      type: "highlight",
      raw: m[0],
      tokens: this.lexer.inlineTokens(m[1]),
    };
  },
  renderer(this: any, token: any) {
    return `<mark class="zp-md-mark">${this.parser.parseInline(token.tokens)}</mark>`;
  },
};


const subscriptExt = {
  name: "subscript",
  level: "inline" as const,
  start(src: string) {
    const m = src.match(/~[^~\s]/);
    return m ? m.index : undefined;
  },
  tokenizer(this: any, src: string) {
    const m = /^~([^~\s][^~\n]*?)~/.exec(src);
    if (!m) return;
    return {
      type: "subscript",
      raw: m[0],
      tokens: this.lexer.inlineTokens(m[1]),
    };
  },
  renderer(this: any, token: any) {
    return `<sub>${this.parser.parseInline(token.tokens)}</sub>`;
  },
};


const superscriptExt = {
  name: "superscript",
  level: "inline" as const,
  start(src: string) {
    const m = src.match(/\^[^\^\s]/);
    return m ? m.index : undefined;
  },
  tokenizer(this: any, src: string) {
    const m = /^\^([^\^\s][^\^\n]*?)\^/.exec(src);
    if (!m) return;
    return {
      type: "superscript",
      raw: m[0],
      tokens: this.lexer.inlineTokens(m[1]),
    };
  },
  renderer(this: any, token: any) {
    return `<sup>${this.parser.parseInline(token.tokens)}</sup>`;
  },
};


const emojiExt = {
  name: "emoji",
  level: "inline" as const,
  start(src: string) {
    const i = src.indexOf(":");
    return i === -1 ? undefined : i;
  },
  tokenizer(_src: string) {
    const m = /^:([a-z0-9_+-]+):/.exec(_src);
    if (!m) return;
    const ch = nodeEmoji.get(m[1]);
    if (!ch || ch === `:${m[1]}:`) return;
    return { type: "emoji", raw: m[0], char: ch };
  },
  renderer(token: any) {
    return `<span class="zp-md-emoji" aria-label="${escapeHtml(token.raw)}">${token.char}</span>`;
  },
};


const defListExt = {
  name: "defList",
  level: "block" as const,
  start(src: string) {
    const m = src.match(/\n: /);
    return m ? m.index : undefined;
  },
  tokenizer(this: any, src: string) {
    const m = /^([^\n]+)\n((?:: +[^\n]+(?:\n|$))+)(?:\n|$)/.exec(src);
    if (!m) return;
    const [raw, term, body] = m;
    const defs = body
      .split(/\r?\n/)
      .filter(Boolean)
      .map((l) => l.replace(/^: +/, ""));
    return {
      type: "defList",
      raw,
      termTokens: this.lexer.inlineTokens(term),
      defTokenGroups: defs.map((d) => this.lexer.inlineTokens(d)),
    };
  },
  renderer(this: any, token: any) {
    const term = this.parser.parseInline(token.termTokens);
    const dds = token.defTokenGroups
      .map((g: any) => `<dd>${this.parser.parseInline(g)}</dd>`)
      .join("");
    return `<dl class="zp-md-dl"><dt>${term}</dt>${dds}</dl>`;
  },
};


interface ParsedDoc {
  html: string;
  hasMermaid: boolean;
}

function buildMarked() {
  const m = new Marked();
  const headingUsed = new Map<string, number>();
  let mermaidSeen = false;

  m.setOptions({ gfm: true, breaks: true });
  m.use(markedFootnote());
  m.use(markedAlert());
  m.use(
    markedKatex({
      throwOnError: false,
      output: "html",
      nonStandard: true,
    }) as any,
  );
  m.use({
    extensions: [
      highlightExt,
      subscriptExt,
      superscriptExt,
      emojiExt,
      defListExt,
    ],
  });

  m.use({
    renderer: {
      heading({ tokens, depth }: any) {
        const raw = (tokens as any[]).map((t) => t.raw ?? "").join("");
        const id = slugify(raw, headingUsed);
        const html = (this as any).parser.parseInline(tokens);
        return (
          `<h${depth} id="${id}" class="zp-md-h">` +
          `<a class="zp-md-anchor" href="#${id}" aria-hidden="true">#</a>` +
          html +
          `</h${depth}>`
        );
      },
      code({ text, lang }: any) {
        const language = (lang || "").trim();
        if (language === "mermaid") {
          mermaidSeen = true;
          return `<div class="zp-md-mermaid" data-source="${escapeHtml(text)}">${escapeHtml(text)}</div>`;
        }
        let highlighted = "";
        let langLabel = language || "text";
        try {
          if (language && hljs.getLanguage(language)) {
            highlighted = hljs.highlight(text, { language }).value;
          } else {
            const auto = hljs.highlightAuto(text);
            highlighted = auto.value;
            langLabel = auto.language || "text";
          }
        } catch {
          highlighted = escapeHtml(text);
        }
        const clipEsc = escapeHtml(text);
        return (
          `<div class="zp-md-codeblock">` +
          `<div class="zp-md-codehead">` +
          `<span class="zp-md-codelang">${escapeHtml(langLabel)}</span>` +
          `<button class="zp-md-copy" type="button" data-clip="${clipEsc}" aria-label="Copy code">Copy</button>` +
          `</div>` +
          `<pre class="zp-md-pre"><code class="hljs language-${escapeHtml(langLabel)}">${highlighted}</code></pre>` +
          `</div>`
        );
      },
      link({ href, title, tokens }: any) {
        const text = (this as any).parser.parseInline(tokens);
        const t = title ? ` title="${escapeHtml(title)}"` : "";
        return `<a class="zp-md-link" href="${escapeHtml(href ?? "")}"${t}>${text}</a>`;
      },
      image({ href, title, text }: any) {
        const t = title ? ` title="${escapeHtml(title)}"` : "";
        return `<img class="zp-md-img" src="${escapeHtml(href ?? "")}" alt="${escapeHtml(text)}"${t} loading="lazy" />`;
      },
      table({ header, rows }: any) {
        const head = header
          .map((c: any) => {
            const align = c.align ? ` style="text-align:${c.align}"` : "";
            return `<th${align}>${(this as any).parser.parseInline(c.tokens)}</th>`;
          })
          .join("");
        const body = rows
          .map((row: any) => {
            const cells = row
              .map((c: any) => {
                const align = c.align ? ` style="text-align:${c.align}"` : "";
                return `<td${align}>${(this as any).parser.parseInline(c.tokens)}</td>`;
              })
              .join("");
            return `<tr>${cells}</tr>`;
          })
          .join("");
        return `<div class="zp-md-tablewrap"><table class="zp-md-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
      },
    },
  });

  return {
    parse(src: string): ParsedDoc {
      headingUsed.clear();
      mermaidSeen = false;
      const html = m.parse(src, { async: false }) as string;
      return { html, hasMermaid: mermaidSeen };
    },
  };
}


interface TocItem {
  id: string;
  text: string;
  depth: number;
}

function extractToc(html: string): TocItem[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const items: TocItem[] = [];
  doc.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
    const depth = Number(h.tagName.substring(1));
    items.push({
      id: h.id,
      text: h.textContent?.replace(/^#\s*/, "").trim() ?? "",
      depth,
    });
  });
  return items;
}


let mermaidPromise: Promise<any> | null = null;
async function getMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = import("mermaid").then(({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        theme: "dark",
        securityLevel: "strict",
        fontFamily: "var(--font-ui)",
      });
      return mermaid;
    });
  }
  return mermaidPromise;
}

async function renderMermaid(host: HTMLElement) {
  const blocks = host.querySelectorAll<HTMLElement>(
    ".zp-md-mermaid:not([data-rendered])",
  );
  if (blocks.length === 0) return;
  const mermaid = await getMermaid();
  for (const block of Array.from(blocks)) {
    block.setAttribute("data-rendered", "1");
    const src = block.getAttribute("data-source") ?? block.textContent ?? "";
    const id = `mmd-${Math.random().toString(36).slice(2, 9)}`;
    try {
      const { svg } = await mermaid.render(id, src);
      block.innerHTML = svg;
    } catch (e: any) {
      block.innerHTML = `<div class="zp-md-mermaid-error">${escapeHtml(`Mermaid: ${e?.message ?? e}`)}</div>`;
    }
  }
}


export function MarkdownPreview({
  content,
  title,
  fontSize = 14,
  compact = false,
}: MarkdownPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [showToc, setShowToc] = useState(false);
  const [debounced, setDebounced] = useState(content);


  useEffect(() => {
    const t = setTimeout(() => setDebounced(content), 120);
    return () => clearTimeout(t);
  }, [content]);


  const marker = useMemo(() => buildMarked(), []);

  const { metadata, rendered, hasMermaid } = useMemo(() => {
    const { data, body } = splitFrontmatter(debounced);
    const parsed = marker.parse(body);


    const safe = DOMPurify.sanitize(parsed.html, {
      USE_PROFILES: { html: true, svg: true, mathMl: true },
      ADD_TAGS: ["details", "summary", "kbd", "mark", "sub", "sup", "video", "audio", "source", "iframe"],
      ADD_ATTR: ["target", "rel", "data-clip", "data-source", "data-rendered", "style", "id", "class"],
      ADD_URI_SAFE_ATTR: ["target"],
    });
    return { metadata: data, rendered: safe, hasMermaid: parsed.hasMermaid };
  }, [debounced, marker]);

  const toc = useMemo(() => extractToc(rendered), [rendered]);


  useEffect(() => {
    const host = containerRef.current;
    if (!host || !hasMermaid) return;
    renderMermaid(host);
  }, [rendered, hasMermaid]);


  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;

      const copyBtn = t.closest<HTMLButtonElement>(".zp-md-copy");
      if (copyBtn) {
        e.preventDefault();
        const raw = copyBtn.getAttribute("data-clip") ?? "";
        const decoded =
          new DOMParser().parseFromString(raw, "text/html").documentElement
            .textContent ?? raw;
        navigator.clipboard
          .writeText(decoded)
          .then(() => {
            copyBtn.textContent = "Copied";
            setTimeout(() => {
              copyBtn.textContent = "Copy";
            }, 1200);
          })
          .catch(() => {
            copyBtn.textContent = "Failed";
            setTimeout(() => {
              copyBtn.textContent = "Copy";
            }, 1500);
          });
        return;
      }

      const a = t.closest<HTMLAnchorElement>("a");
      if (a) {
        const href = a.getAttribute("href") ?? "";
        if (href.startsWith("#")) {
          e.preventDefault();
          try {
            const el = root.querySelector(href);
            el?.scrollIntoView({ behavior: "smooth", block: "start" });
          } catch {

          }
          return;
        }
        if (/^(https?:|mailto:)/i.test(href)) {
          e.preventDefault();
          openUrl(href).catch(() => {});
          return;
        }
      }
    };

    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [rendered]);

  function scrollToToc(id: string) {
    const root = containerRef.current;
    if (!root) return;
    try {
      const el = root.querySelector("#" + CSS.escape(id));
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {

    }
  }

  const hasMetadata = Object.keys(metadata).length > 0;

  return (
    <div
      className="zp-md-host h-full flex flex-col"
      style={{ background: "var(--zp-bg-1)", fontSize }}
    >

      {!compact && <div
        className="flex items-center shrink-0"
        style={{
          height: 32,
          padding: "0 12px",
          gap: 8,
          background: "var(--zp-bg-1)",
          borderBottom: "1px solid var(--zp-border-hair)",
          fontFamily: "var(--font-ui)",
          fontSize: 11,
          color: "var(--zp-text-3)",
        }}
      >
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: 999,
            background: "var(--zp-accent)",
            flexShrink: 0,
          }}
        />
        <span
          style={{
            color: "var(--zp-text-2)",
            fontWeight: 500,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            minWidth: 0,
            flex: 1,
          }}
          title={title ?? "Preview"}
        >
          {title ?? "Markdown preview"}
        </span>
        {toc.length > 0 && (
          <button
            onClick={() => setShowToc((v) => !v)}
            title={showToc ? "Hide table of contents" : "Show table of contents"}
            style={{
              padding: "2px 8px",
              borderRadius: 5,
              border: `1px solid ${showToc ? "var(--zp-accent-dim)" : "var(--zp-border-hair)"}`,
              background: showToc ? "rgba(122,162,255,0.10)" : "transparent",
              color: showToc ? "var(--zp-accent)" : "var(--zp-text-2)",
              fontFamily: "var(--font-ui)",
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: "0.05em",
              cursor: "pointer",
            }}
          >
            TOC
          </button>
        )}
      </div>}


      <div className="flex-1 flex min-h-0" style={{ minWidth: 0 }}>
        <div
          ref={containerRef}
          className="zp-md-body flex-1 overflow-auto"
          style={{ minWidth: 0, padding: compact ? "12px 16px 24px" : "32px 40px 80px" }}
        >
          {hasMetadata && (
            <div className="zp-md-frontmatter">
              <div className="zp-md-frontmatter-title">FRONTMATTER</div>
              <dl>
                {Object.entries(metadata).map(([k, v]) => (
                  <div key={k} className="zp-md-frontmatter-row">
                    <dt>{k}</dt>
                    <dd>
                      {Array.isArray(v) ? (
                        v.length === 0 ? (
                          <span className="zp-md-frontmatter-empty">—</span>
                        ) : (
                          v.map((item, i) => (
                            <span key={i} className="zp-md-frontmatter-tag">
                              {item}
                            </span>
                          ))
                        )
                      ) : (
                        v
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          <div dangerouslySetInnerHTML={{ __html: rendered }} />
        </div>

        {showToc && (
          <aside
            className="zp-md-toc shrink-0 overflow-auto"
            style={{
              width: 220,
              borderLeft: "1px solid var(--zp-border-hair)",
              padding: "20px 16px",
              background: "var(--zp-bg-0)",
              fontFamily: "var(--font-ui)",
              fontSize: 11,
            }}
          >
            <div
              style={{
                fontSize: 9,
                letterSpacing: "0.12em",
                fontWeight: 700,
                color: "var(--zp-text-3)",
                marginBottom: 10,
              }}
            >
              CONTENTS
            </div>
            {toc.length === 0 ? (
              <div style={{ color: "var(--zp-text-3)", fontSize: 11 }}>
                No headings yet.
              </div>
            ) : (
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {toc.map((it, idx) => (
                  <li key={idx} style={{ margin: 0, padding: 0 }}>
                    <button
                      onClick={() => scrollToToc(it.id)}
                      style={{
                        display: "block",
                        textAlign: "left",
                        width: "100%",
                        padding: "4px 0 4px",
                        paddingLeft: (it.depth - 1) * 12,
                        background: "transparent",
                        border: "none",
                        color: "var(--zp-text-2)",
                        fontSize: 11,
                        cursor: "pointer",
                        fontWeight: it.depth <= 2 ? 500 : 400,
                        lineHeight: 1.4,
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.color = "var(--zp-accent)")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.color = "var(--zp-text-2)")
                      }
                    >
                      {it.text}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

export default MarkdownPreview;
