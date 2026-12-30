import { xmlEscape } from "@/lib/seo";

export type RssItem = {
  title: string;
  link: string;
  guid: string;
  pubDate: Date;
  description?: string | null;
  category?: string | null;
};

export function buildRss(opts: {
  title: string;
  link: string;
  selfLink: string;
  description: string;
  items: RssItem[];
}): string {
  const items = opts.items
    .map(
      (item) => `    <item>
      <title>${xmlEscape(item.title)}</title>
      <link>${xmlEscape(item.link)}</link>
      <guid isPermaLink="true">${xmlEscape(item.guid)}</guid>
      <pubDate>${item.pubDate.toUTCString()}</pubDate>${
        item.category ? `\n      <category>${xmlEscape(item.category)}</category>` : ""
      }${
        item.description
          ? `\n      <description>${xmlEscape(item.description)}</description>`
          : ""
      }
    </item>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(opts.title)}</title>
    <link>${xmlEscape(opts.link)}</link>
    <description>${xmlEscape(opts.description)}</description>
    <language>bn</language>
    <atom:link href="${xmlEscape(opts.selfLink)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

export function xmlResponse(xml: string, maxAge = 300): Response {
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 2}`,
    },
  });
}
