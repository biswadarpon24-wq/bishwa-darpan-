// ভিডিও-লিংক থেকে নিরাপদ এমবেড-ঠিকানা। শুধু YouTube ও Facebook অনুমোদিত।
export type EmbedInfo = { provider: "youtube" | "facebook"; src: string };

export function parseEmbed(rawUrl: unknown): EmbedInfo | null {
  if (typeof rawUrl !== "string") return null;
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const host = url.hostname.toLowerCase().replace(/^(www|m|web)\./, "");

  if (host === "youtube.com" || host === "youtu.be") {
    let id: string | null = null;
    if (host === "youtu.be") {
      id = url.pathname.split("/")[1] ?? null;
    } else if (url.pathname === "/watch") {
      id = url.searchParams.get("v");
    } else {
      const m = url.pathname.match(/^\/(shorts|embed|live)\/([^/?]+)/);
      id = m ? m[2] : null;
    }
    if (id && /^[A-Za-z0-9_-]{6,20}$/.test(id)) {
      return {
        provider: "youtube",
        src: `https://www.youtube-nocookie.com/embed/${id}`,
      };
    }
    return null;
  }

  if (host === "facebook.com" || host === "fb.watch") {
    return {
      provider: "facebook",
      src: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
        url.toString(),
      )}&show_text=false`,
    };
  }

  return null;
}
