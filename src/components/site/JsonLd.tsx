// সার্চ ইঞ্জিনের জন্য কাঠামোবদ্ধ তথ্য (structured data)
export default function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
