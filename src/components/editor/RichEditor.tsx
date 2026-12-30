"use client";

import { useState } from "react";
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Image } from "@tiptap/extension-image";
import { Node, mergeAttributes } from "@tiptap/core";
import MediaPicker from "@/components/admin/MediaPicker";
import { mediaUrl, type MediaItem } from "@/lib/media";
import { parseEmbed } from "@/lib/embed";

// ভিডিও এমবেড ব্লক (YouTube / Facebook লিংক)
const Embed = Node.create({
  name: "embed",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return { url: { default: null } };
  },
  parseHTML() {
    return [{ tag: "div[data-embed]" }];
  },
  renderHTML({ HTMLAttributes, node }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-embed": "", class: "embed-block" }),
      `ভিডিও: ${node.attrs.url}`,
    ];
  },
});

function ToolButton({
  label,
  title,
  active = false,
  disabled = false,
  onClick,
}: {
  label: string;
  title: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`min-h-11 min-w-11 shrink-0 rounded-md border px-3 text-base font-medium disabled:opacity-40 ${
        active
          ? "border-brand bg-brand text-on-brand"
          : "border-rule bg-paper hover:bg-panel"
      }`}
    >
      {label}
    </button>
  );
}

export default function RichEditor({
  initialContent,
  onChange,
}: {
  initialContent: unknown;
  onChange: (json: unknown) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false },
      }),
      Image,
      Embed,
    ],
    content: initialContent as JSONContent,
    editorProps: {
      attributes: {
        class: "rich min-h-72 px-3 py-3 focus:outline-none",
        "aria-label": "খবরের মূল লেখা",
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.getJSON()),
  });

  if (!editor) {
    return <div className="min-h-72 rounded-md border border-rule bg-panel" />;
  }

  function setLink() {
    if (!editor) return;
    const previous = (editor.getAttributes("link").href as string | undefined) ?? "https://";
    const url = window.prompt("লিংকের ঠিকানা (https://… দিয়ে শুরু)", previous);
    if (url === null) return;
    const trimmed = url.trim();
    if (trimmed === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    if (!/^(https?:\/\/|mailto:)/i.test(trimmed)) {
      window.alert("লিংক https:// বা http:// দিয়ে শুরু হতে হবে");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
  }

  function addVideo() {
    if (!editor) return;
    const url = window.prompt("YouTube বা Facebook ভিডিওর লিংক দিন");
    if (!url) return;
    if (!parseEmbed(url)) {
      window.alert("শুধু YouTube বা Facebook ভিডিওর লিংক দেওয়া যাবে");
      return;
    }
    editor.chain().focus().insertContent({ type: "embed", attrs: { url: url.trim() } }).run();
  }

  function addImage(item: MediaItem) {
    const src = mediaUrl(item.path);
    if (!src || !editor) return;
    const title = [item.caption, item.credit].filter(Boolean).join(" | ");
    editor
      .chain()
      .focus()
      .setImage({ src, alt: item.alt || item.caption || "", title })
      .run();
    setPickerOpen(false);
  }

  return (
    <div className="rounded-md border border-rule bg-paper">
      <div
        role="toolbar"
        aria-label="লেখার সরঞ্জাম"
        className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-rule bg-paper p-2"
      >
        <ToolButton label="B" title="মোটা" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} />
        <ToolButton label="I" title="বাঁকা" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} />
        <ToolButton label="U" title="নিচে দাগ" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()} />
        <ToolButton label="H2" title="বড় উপশিরোনাম" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} />
        <ToolButton label="H3" title="ছোট উপশিরোনাম" active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} />
        <ToolButton label="• তালিকা" title="বুলেট তালিকা" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} />
        <ToolButton label="১. তালিকা" title="সংখ্যার তালিকা" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} />
        <ToolButton label="উদ্ধৃতি" title="উদ্ধৃতি" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()} />
        <ToolButton label="লিংক" title="লিংক বসান" active={editor.isActive("link")} onClick={setLink} />
        <ToolButton label="ছবি" title="ছবি বসান" onClick={() => setPickerOpen(true)} />
        <ToolButton label="ভিডিও" title="ভিডিও বসান" onClick={addVideo} />
        <ToolButton label="রেখা" title="আড়াআড়ি রেখা" onClick={() => editor.chain().focus().setHorizontalRule().run()} />
        <ToolButton label="↶" title="আগের অবস্থায়" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()} />
        <ToolButton label="↷" title="আবার করুন" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()} />
      </div>
      <EditorContent editor={editor} />
      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={addImage}
      />
    </div>
  );
}
