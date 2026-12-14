// Two-level organisation (activity → group) and duplicate collapsing for the Live list.
import type { Channel } from "./api";
import { channelKey } from "./tools";
import { GROUP_ORDER, groupsOf } from "./groups";

const ACTIVITY_WORDS = new Set([
  "movies", "series", "classic", "entertainment", "comedy", "general", "lifestyle", "family", "culture", "cooking", "travel", "shop",
  "animation", "news", "weather", "business", "legislative", "auto", "outdoor", "relax", "science", "sports", "kids", "music",
  "documentary", "education", "religious", "undefined", "other", "",
]);

/**
 * The group a channel sits in inside its activity: the playlist's own group-title when it is meaningful
 * (e.g. "beIN Sports", "MBC", "Rotana"), otherwise its country, otherwise the language.
 */
export function subGroupOf(c: Channel, regionName: (code: string) => string): string {
  const g = (c.group ?? "").trim();
  const generic = ACTIVITY_WORDS.has(g.toLowerCase()) || /^iptv-org/i.test(g);
  if (g && !generic) return g.replace(/\s+/g, " ");
  if (c.country) return regionName(c.country);
  if (c.languages?.[0]) return c.languages[0].toUpperCase();
  return "—";
}

const score = (c: Channel, okIds?: Set<string>) =>
  (okIds?.has(c.id) ? 8 : 0) + (/^https:/i.test(c.streamUrl ?? "") ? 4 : 0) + (c.logoUrl ? 2 : 0) + (c.epgChannelId ? 1 : 0);

/**
 * Collapses duplicates for display only: identical links, and the same station under slightly different names
 * (quality tags, Arabic spelling variants). The best copy is shown; the others stay saved and remain available
 * as "other sources" in the player, so nothing is lost.
 */
export function collapseDuplicates(list: Channel[], okIds?: Set<string>): { shown: Channel[]; hidden: number } {
  const bestByKey = new Map<string, Channel>();
  const seenUrl = new Set<string>();
  for (const c of list) {
    const url = (c.streamUrl ?? "").trim().replace(/\/$/, "").toLowerCase();
    if (url && seenUrl.has(url)) continue;
    if (url) seenUrl.add(url);
    const k = channelKey(c.name) || `#${c.id}`;
    const cur = bestByKey.get(k);
    if (!cur || score(c, okIds) > score(cur, okIds)) bestByKey.set(k, c);
  }
  const keep = new Set([...bestByKey.values()].map((c) => c.id));
  const shown = list.filter((c) => keep.has(c.id));
  return { shown, hidden: list.length - shown.length };
}

/** Exact copies only (same stream link): safe to delete permanently, the first copy is kept. */
export function exactDuplicates(list: Channel[]): Channel[] {
  const seen = new Set<string>();
  const extra: Channel[] = [];
  for (const c of [...list].sort((a, b) => a.sortOrder - b.sortOrder)) {
    const url = (c.streamUrl ?? "").trim().replace(/\/$/, "").toLowerCase();
    if (!url) continue;
    if (seen.has(url)) extra.push(c);
    else seen.add(url);
  }
  return extra;
}

/** Public playlists of channels that are officially free to watch (no paid or encrypted channels). */
export const LEGAL_PLAYLISTS = [
  { name: "Free-TV (قنوات مجانية رسمية)", url: "https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8" },
];

/**
 * Plan for a permanent clean-up and re-order, shown to the user before anything changes.
 * - exact: copies with the very same stream link (always safe to remove; the first copy stays).
 * - sameName: the same station under another link (kept copy = the best one: working, https, logo, guide).
 *   Removing these also removes the backup links the player offers when one source fails, so it is optional.
 * - order(dropSameName): the kept channels in the proposed order — favourites first, then Arabic, then each
 *   category in the usual order; inside a category by its group (MBC, beIN, …) and then by name.
 */
export function planCleanup(all: Channel[], favs: string[], regionName: (code: string) => string, okIds?: Set<string>) {
  const exact = exactDuplicates(all);
  const exactIds = new Set(exact.map((c) => c.id));
  const rest = all.filter((c) => !exactIds.has(c.id));
  const best = new Map<string, Channel>();
  for (const c of [...rest].sort((a, b) => a.sortOrder - b.sortOrder)) {
    const k = channelKey(c.name);
    if (!k) continue;
    const cur = best.get(k);
    if (!cur || score(c, okIds) > score(cur, okIds)) best.set(k, c);
  }
  const sameName = rest.filter((c) => { const k = channelKey(c.name); return !!k && best.get(k)!.id !== c.id; });
  const sameNameIds = new Set(sameName.map((c) => c.id));
  const favRank = new Map(favs.map((id, i) => [id, i]));
  const rankOf = (c: Channel) => {
    if (favRank.has(c.id)) return -1000 + favRank.get(c.id)!;
    const gs = groupsOf(c);
    const ranks = gs.map((g) => GROUP_ORDER.indexOf(g)).filter((i) => i > 0);
    return ranks.length ? Math.min(...ranks) : GROUP_ORDER.length;
  };
  const collator = new Intl.Collator(["ar", "en"], { sensitivity: "base", numeric: true });
  const order = (dropSameName: boolean) => {
    const kept = rest.filter((c) => !dropSameName || !sameNameIds.has(c.id));
    const keyed = kept.map((c) => ({ c, r: rankOf(c), g: subGroupOf(c, regionName) }));
    keyed.sort((a, b) => Number(a.c.hidden) - Number(b.c.hidden) || a.r - b.r || collator.compare(a.g, b.g) || collator.compare(a.c.name, b.c.name));
    return keyed.map((x) => x.c);
  };
  return { exact, sameName, order };
}
