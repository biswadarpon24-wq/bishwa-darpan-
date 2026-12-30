// এডিটরের (TipTap) JSON কাঠামোর টাইপ ও সহায়ক ফাংশন
export type RichMark = { type: string; attrs?: Record<string, unknown> };

export type RichNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichNode[];
  marks?: RichMark[];
  text?: string;
};

export const emptyDoc: RichNode = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export function isValidDoc(value: unknown): value is RichNode {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as RichNode).type === "doc" &&
    Array.isArray((value as RichNode).content)
  );
}

// ডকুমেন্টের সব লেখা একসঙ্গে
export function plainText(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const n = node as RichNode;
  if (typeof n.text === "string") return n.text;
  if (!Array.isArray(n.content)) return "";
  return n.content
    .map((child) => plainText(child))
    .join(n.type === "doc" ? "\n" : " ")
    .trim();
}

// পড়তে কত মিনিট লাগবে (মিনিটে প্রায় ১৮০ শব্দ ধরে)
export function readingMinutes(doc: unknown): number {
  const words = plainText(doc).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}
