/**
 * YouTube inside the receiver without an API key: videos found through YouTube's own public
 * search page (and, as a fallback, the public RSS feeds of a few well-known channels).
 * Everything plays through YouTube's official embed player in the app's fixed screen.
 */
export interface YtVideo {
  id: string;
  title: string;
  channel: string;
  duration: string;
  views: string;
  published: string;
  live: boolean;
}

export interface YtCategory { id: string; label: string; query: string; channels: string[] }

/** Categories shown beside the screen; each one is a YouTube search, with a few channel feeds to fall back on. */
export const YT_CATEGORIES: YtCategory[] = [
  { id: "home", label: "الرئيسية", query: "الأكثر مشاهدة اليوم", channels: ["UCfiwzLy-8yKzIbsmZTzxDgw", "UCIJXOvggjKtCagMfxvcCzAA", "UCahpxixMCwoANAftn6IxkTg"] },
  { id: "live", label: "بث مباشر", query: "بث مباشر الآن", channels: [] },
  { id: "news", label: "أخبار", query: "أخبار اليوم", channels: ["UCfiwzLy-8yKzIbsmZTzxDgw", "UCahpxixMCwoANAftn6IxkTg", "UCIJXOvggjKtCagMfxvcCzAA", "UCelk6aHijZq-GJBBB9YpReA"] },
  { id: "sports", label: "رياضة", query: "ملخص مباراة اليوم", channels: [] },
  { id: "series", label: "مسلسلات وأفلام", query: "مسلسل الحلقة الأولى كاملة", channels: [] },
  { id: "kids", label: "أطفال", query: "كرتون أطفال عربي", channels: [] },
  { id: "quran", label: "قرآن", query: "تلاوة قرآن خاشعة", channels: [] },
  { id: "music", label: "أناشيد وموسيقى", query: "أناشيد جديدة", channels: [] },
  { id: "science", label: "علوم ومعرفة", query: "وثائقي علمي عربي", channels: ["UCsXVk37bltHxD1rDPwtNM8Q"] },
  { id: "cooking", label: "طبخ", query: "وصفات طبخ سهلة", channels: [] },
];

const VIDEO_ID = /^[a-zA-Z0-9_-]{11}$/;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

const text = (v: unknown): string => {
  if (!v || typeof v !== "object") return "";
  const o = v as { simpleText?: unknown; runs?: unknown };
  if (typeof o.simpleText === "string") return o.simpleText;
  if (Array.isArray(o.runs)) return o.runs.map((r) => (r && typeof r === "object" && typeof (r as { text?: unknown }).text === "string" ? (r as { text: string }).text : "")).join("");
  return "";
};

/** Pulls every videoRenderer out of YouTube's page data, in page order. */
export function videosFromInitialData(data: unknown, max = 40): YtVideo[] {
  const out: YtVideo[] = [];
  const seen = new Set<string>();
  const stack: unknown[] = [data];
  let guard = 0;
  while (stack.length && out.length < max && guard++ < 200000) {
    const node = stack.pop();
    if (!node || typeof node !== "object") continue;
    if (Array.isArray(node)) { for (let i = node.length - 1; i >= 0; i--) stack.push(node[i]); continue; }
    const rec = node as Record<string, unknown>;
    const vr = rec.videoRenderer as Record<string, unknown> | undefined;
    if (vr && typeof vr.videoId === "string" && VIDEO_ID.test(vr.videoId) && !seen.has(vr.videoId)) {
      seen.add(vr.videoId);
      const badges = JSON.stringify(vr.badges ?? "") + JSON.stringify(vr.thumbnailOverlays ?? "");
      out.push({
        id: vr.videoId,
        title: text(vr.title).slice(0, 200),
        channel: text(vr.ownerText ?? vr.longBylineText).slice(0, 120),
        duration: text(vr.lengthText).slice(0, 20),
        views: text(vr.shortViewCountText ?? vr.viewCountText).slice(0, 40),
        published: text(vr.publishedTimeText).slice(0, 40),
        live: /LIVE/.test(badges),
      });
      continue;
    }
    const keys = Object.keys(rec);
    for (let i = keys.length - 1; i >= 0; i--) stack.push(rec[keys[i]!]);
  }
  return out;
}

/** Finds `ytInitialData` in a YouTube HTML page. */
export function initialDataFromHtml(html: string): unknown {
  const m = /(?:var\s+ytInitialData|window\["ytInitialData"\])\s*=\s*(\{[\s\S]*?\});\s*<\/script>/.exec(html);
  if (!m || !m[1]) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/** Reads a channel's public RSS feed (latest uploads). */
export function videosFromRss(xml: string): YtVideo[] {
  const out: YtVideo[] = [];
  for (const entry of xml.split("<entry>").slice(1)) {
    const id = /<yt:videoId>([^<]+)<\/yt:videoId>/.exec(entry)?.[1] ?? "";
    if (!VIDEO_ID.test(id)) continue;
    out.push({
      id,
      title: decode(/<title>([^<]*)<\/title>/.exec(entry)?.[1] ?? "").slice(0, 200),
      channel: decode(/<author>\s*<name>([^<]*)<\/name>/.exec(entry)?.[1] ?? "").slice(0, 120),
      duration: "",
      views: "",
      published: (/<published>([^<]+)<\/published>/.exec(entry)?.[1] ?? "").slice(0, 10),
      live: false,
    });
  }
  return out;
}

const cache = new Map<string, { at: number; videos: YtVideo[] }>();
const TTL = 15 * 60 * 1000;

async function cached(key: string, load: () => Promise<YtVideo[]>): Promise<YtVideo[]> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.videos;
  const videos = await load();
  if (videos.length) {
    if (cache.size > 300) cache.clear();
    cache.set(key, { at: Date.now(), videos });
  }
  return videos.length ? videos : hit?.videos ?? [];
}

export async function searchYouTube(query: string, fetcher: Fetcher = fetch, live = false): Promise<YtVideo[]> {
  const q = query.trim().slice(0, 120);
  if (!q) return [];
  return cached(`s:${live ? "l:" : ""}${q}`, async () => {
    try {
      // sp=EgJAAQ%3D%3D asks YouTube for live videos only.
      const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=ar&gl=AE${live ? "&sp=EgJAAQ%253D%253D" : ""}`;
      const r = await fetcher(url, { headers: { "user-agent": UA, "accept-language": "ar,en;q=0.8", cookie: "CONSENT=YES+1; SOCS=CAI" }, signal: AbortSignal.timeout(8000) });
      if (!r.ok) return [];
      return videosFromInitialData(initialDataFromHtml(await r.text()));
    } catch { return []; }
  });
}

export async function channelFeed(channelId: string, fetcher: Fetcher = fetch): Promise<YtVideo[]> {
  if (!/^UC[a-zA-Z0-9_-]{22}$/.test(channelId)) return [];
  return cached(`c:${channelId}`, async () => {
    try {
      const r = await fetcher(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(8000) });
      if (!r.ok) return [];
      return videosFromRss(await r.text());
    } catch { return []; }
  });
}

/** A category's videos: its YouTube search first, then its channel feeds mixed in when the search is thin. */
export async function categoryFeed(cat: YtCategory, fetcher: Fetcher = fetch): Promise<{ videos: YtVideo[]; via: "search" | "rss" | "none" }> {
  if (cat.id === "home") {
    // The home page mixes the newest of each section, a few from each in turn.
    const parts = await Promise.all(["news", "series", "sports", "live", "kids", "music"].map((id) => {
      const c = YT_CATEGORIES.find((x) => x.id === id)!;
      return searchYouTube(c.query, fetcher, id === "live");
    }));
    const mixed: YtVideo[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) for (const p of parts) { const v = p[i]; if (v && !seen.has(v.id)) { seen.add(v.id); mixed.push(v); } }
    if (mixed.length >= 8) return { videos: mixed.slice(0, 48), via: "search" };
  }
  const found = await searchYouTube(cat.query, fetcher, cat.id === "live");
  if (found.length >= 8) return { videos: found, via: "search" };
  const feeds = await Promise.all(cat.channels.map((c) => channelFeed(c, fetcher)));
  const mixed: YtVideo[] = [...found];
  const seen = new Set(found.map((v) => v.id));
  for (let i = 0; i < 15; i++) for (const f of feeds) { const v = f[i]; if (v && !seen.has(v.id)) { seen.add(v.id); mixed.push(v); } }
  return { videos: mixed.slice(0, 40), via: found.length ? "search" : mixed.length ? "rss" : "none" };
}
