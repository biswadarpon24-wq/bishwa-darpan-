import { Fragment, type ReactNode } from "react";
import { parseEmbed } from "@/lib/embed";
import type { RichMark, RichNode } from "@/lib/tiptap";

// এডিটরের JSON থেকে সরাসরি React উপাদান বানায়। কাঁচা HTML বসানো হয় না,
// তাই লেখার ভেতরে স্ক্রিপ্ট ঢুকিয়ে দেওয়ার (XSS) সুযোগ নেই।

function safeUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (/^(https?:|mailto:|tel:)/i.test(v) || v.startsWith("/") || v.startsWith("#")) {
    return v;
  }
  return null;
}

function applyMarks(text: string, marks: RichMark[] | undefined, key: string) {
  let out: ReactNode = text;
  for (const mark of marks ?? []) {
    switch (mark.type) {
      case "bold":
        out = <strong>{out}</strong>;
        break;
      case "italic":
        out = <em>{out}</em>;
        break;
      case "underline":
        out = <u>{out}</u>;
        break;
      case "strike":
        out = <s>{out}</s>;
        break;
      case "code":
        out = <code>{out}</code>;
        break;
      case "link": {
        const href = safeUrl(mark.attrs?.href);
        if (href) {
          const external = /^https?:/i.test(href);
          out = (
            <a
              href={href}
              rel="noopener noreferrer nofollow"
              target={external ? "_blank" : undefined}
            >
              {out}
            </a>
          );
        }
        break;
      }
    }
  }
  return <Fragment key={key}>{out}</Fragment>;
}

function renderChildren(nodes: RichNode[] | undefined, prefix: string): ReactNode[] {
  return (nodes ?? []).map((child, index) => renderNode(child, `${prefix}-${index}`));
}

function renderNode(node: RichNode, key: string): ReactNode {
  switch (node.type) {
    case "text":
      return applyMarks(node.text ?? "", node.marks, key);

    case "paragraph":
      if (!node.content || node.content.length === 0) return null;
      return <p key={key}>{renderChildren(node.content, key)}</p>;

    case "heading": {
      const raw = Number(node.attrs?.level ?? 2);
      const level = Math.min(4, Math.max(2, Number.isFinite(raw) ? raw : 2));
      const Tag = `h${level}` as "h2" | "h3" | "h4";
      return <Tag key={key}>{renderChildren(node.content, key)}</Tag>;
    }

    case "bulletList":
      return <ul key={key}>{renderChildren(node.content, key)}</ul>;
    case "orderedList":
      return <ol key={key}>{renderChildren(node.content, key)}</ol>;
    case "listItem":
      return <li key={key}>{renderChildren(node.content, key)}</li>;
    case "blockquote":
      return <blockquote key={key}>{renderChildren(node.content, key)}</blockquote>;
    case "horizontalRule":
      return <hr key={key} />;
    case "hardBreak":
      return <br key={key} />;

    case "codeBlock":
      return (
        <pre key={key}>
          <code>{renderChildren(node.content, key)}</code>
        </pre>
      );

    case "image": {
      const src = safeUrl(node.attrs?.src);
      if (!src) return null;
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
      const caption = typeof node.attrs?.title === "string" ? node.attrs.title : "";
      return (
        <figure key={key}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} loading="lazy" decoding="async" />
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
      );
    }

    case "embed": {
      const info = parseEmbed(node.attrs?.url);
      if (!info) {
        const href = safeUrl(node.attrs?.url);
        return href ? (
          <p key={key}>
            <a href={href} rel="noopener noreferrer nofollow" target="_blank">
              {href}
            </a>
          </p>
        ) : null;
      }
      return (
        <div key={key} className="embed">
          <iframe
            src={info.src}
            title="এমবেড করা ভিডিও"
            loading="lazy"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      );
    }

    default:
      return node.content ? (
        <Fragment key={key}>{renderChildren(node.content, key)}</Fragment>
      ) : null;
  }
}

export default function RichText({
  doc,
  className = "",
}: {
  doc: unknown;
  className?: string;
}) {
  const root = doc as RichNode | null;
  if (!root || root.type !== "doc" || !Array.isArray(root.content)) return null;
  return (
    <div className={`rich ${className}`.trim()}>
      {renderChildren(root.content, "n")}
    </div>
  );
}
