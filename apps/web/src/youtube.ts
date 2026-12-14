/** YouTube links that play inside the app's own player, with one tap. */
export type YtKind = "video" | "live" | "playlist";
export interface YtItem { kind: YtKind; id: string; title: string; start?: number }

const HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be", "www.youtu.be", "youtube-nocookie.com", "www.youtube-nocookie.com"]);
const VIDEO = /^[a-zA-Z0-9_-]{11}$/;
const CHANNEL = /^UC[a-zA-Z0-9_-]{22}$/;
const LIST = /^[a-zA-Z0-9_-]{10,64}$/;

function seconds(t: string | null): number | undefined {
  if (!t) return undefined;
  if (/^\d+$/.test(t)) return Number(t);
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
  if (!m || !m[0]) return undefined;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}

/** Reads a YouTube video, short, live, playlist or channel (UC…) link, or a bare 11-character video id. Anything else is null. */
export function parseYouTube(input: string, title = ""): YtItem | null {
  const value = (input ?? "").trim();
  if (!value) return null;
  if (VIDEO.test(value)) return { kind: "video", id: value, title };
  if (CHANNEL.test(value)) return { kind: "live", id: value, title };
  let url: URL;
  try { url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`); } catch { return null; }
  if (!HOSTS.has(url.hostname.toLowerCase())) return null;
  const parts = url.pathname.split("/").filter(Boolean);
  const start = seconds(url.searchParams.get("t") ?? url.searchParams.get("start"));
  const pick = (id: string | undefined | null): YtItem | null => (id && VIDEO.test(id) ? { kind: "video", id, title, start } : null);
  if (url.hostname.toLowerCase().endsWith("youtu.be")) return pick(parts[0]);
  const v = pick(url.searchParams.get("v"));
  if (v) return v;
  const head = parts[0] ?? "";
  if (["shorts", "embed", "live", "v", "e"].includes(head)) {
    if (head === "embed" && parts[1] === "live_stream") {
      const ch = url.searchParams.get("channel");
      return ch && CHANNEL.test(ch) ? { kind: "live", id: ch, title } : null;
    }
    if (head === "embed" && parts[1] === "videoseries") {
      const l = url.searchParams.get("list");
      return l && LIST.test(l) ? { kind: "playlist", id: l, title } : null;
    }
    return pick(parts[1]);
  }
  if (head === "channel" && parts[1] && CHANNEL.test(parts[1])) return { kind: "live", id: parts[1], title };
  const list = url.searchParams.get("list");
  if (list && LIST.test(list)) return { kind: "playlist", id: list, title };
  return null;
}

/** A link to a channel by its @name can't be played without YouTube's search key; the viewer is told to paste a video or live link instead. */
export const isHandleLink = (input: string) => /(^|\/\/)(www\.|m\.)?youtube\.com\/(@|c\/|user\/)/i.test((input ?? "").trim());

export function embedUrl(item: YtItem): string {
  const common = "autoplay=1&playsinline=1&rel=0&modestbranding=1";
  if (item.kind === "live") return `https://www.youtube.com/embed/live_stream?channel=${item.id}&${common}`;
  if (item.kind === "playlist") return `https://www.youtube-nocookie.com/embed/videoseries?list=${item.id}&${common}`;
  return `https://www.youtube-nocookie.com/embed/${item.id}?${common}${item.start ? `&start=${item.start}` : ""}`;
}

export const thumbOf = (item: YtItem) => (item.kind === "video" ? `https://i.ytimg.com/vi/${item.id}/mqdefault.jpg` : "");
export const ytKey = (item: YtItem) => `${item.kind}:${item.id}`;

/** Best-effort title for a pasted video, from YouTube's public oEmbed. Empty when it can't be read. */
export async function ytTitle(item: YtItem): Promise<string> {
  if (item.kind !== "video") return "";
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${item.id}`)}`);
    if (!r.ok) return "";
    const j = (await r.json()) as { title?: unknown };
    return typeof j.title === "string" ? j.title.slice(0, 200) : "";
  } catch { return ""; }
}

const KEY = "receiver.yt.recent";
export function loadYtRecent(): YtItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter((x): x is YtItem => !!x && typeof x === "object" && typeof (x as YtItem).id === "string" && ["video", "live", "playlist"].includes((x as YtItem).kind)).slice(0, 24);
  } catch { return []; }
}
export function pushYtRecent(item: YtItem): YtItem[] {
  const next = [item, ...loadYtRecent().filter((x) => ytKey(x) !== ytKey(item))].slice(0, 24);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}
export function forgetYtRecent(): YtItem[] {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  return [];
}
