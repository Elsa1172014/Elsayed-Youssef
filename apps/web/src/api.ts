import type { Candidate, Diagnosis } from "./core";
export interface Channel {
  id: string;
  sourceId?: string;
  premiumId?: string;
  name: string;
  streamUrl: string;
  logoUrl?: string;
  group?: string;
  country?: string;
  languages?: string[];
  categories?: string[];
  epgChannelId?: string;
  sortOrder: number;
  hidden: boolean;
}
export interface NilesatResult {
  sourceId?: string; added: number; already: number; removed: number; missing: number; total: number;
  groups: { id: string; label: string; added: number; already: number; removed: number; missing: string[] }[];
}
export interface Programme {
  title: string;
  start: string;
  stop: string;
  category?: string;
}
export type NowNext = Record<string, { now?: Programme; next?: Programme }>;
export type Grid = Record<string, Programme[]>;
export interface Suggestion {
  channelId: string;
  epgChannelId: string;
  confidence: number;
}
export interface Source {
  id: string;
  type: "m3u_url" | "m3u_file" | "xtream" | "xmltv" | "tuner";
  name: string;
  enabled: boolean;
  url?: string;
  lastSyncAt?: string;
}
export interface CatalogEntry {
  id: string;
  name: string;
  country?: string;
  languages: string[];
  categories: string[];
  provenance: string;
  streams: { url: string; status: string }[];
}
export interface CatalogFilter {
  q?: string;
  country?: string;
  category?: string;
  language?: string;
  arabic?: string;
  europe?: string;
  /** Comma-separated ISO country codes (an iptv-org region). */
  countries?: string;
}
export interface HubProviders { link?: string; flatrate?: { name: string; logo?: string }[]; free?: { name: string; logo?: string }[]; ads?: { name: string; logo?: string }[]; rent?: { name: string; logo?: string }[]; buy?: { name: string; logo?: string }[] }
export interface HubTitle {
  id: number; source: "tmdb" | "archive" | "own"; tmdbId?: number; posterUrl?: string; releaseYear?: number; runtimeMin?: number; licenseUrl?: string; sourcePage?: string; kind: "movie" | "tv"; title: string; originalTitle?: string; overview?: string; posterPath?: string; backdropPath?: string;
  releaseDate?: string; voteAverage?: number; genres: string[]; providers: HubProviders; providersRegion?: string; trendingRank?: number; featured: boolean; licensedCount: number;
}
export interface HubPlaySource { id: number; label: string; url: string; kind: "hls" | "dash" | "mp4"; drmSystem?: "widevine" | "playready" | "fairplay" | "clearkey"; licenseUrl?: string }
export interface HubAdminSource extends HubPlaySource { rightsHolder: string; licenseRef: string; validUntil?: string; enabled: boolean }
export interface HubMatch { idEvent: string; idLeague: string; league?: string; sport?: string; homeTeam?: string; awayTeam?: string; homeBadge?: string; awayBadge?: string; eventTime?: string; venue?: string; status?: string; homeScore?: number; awayScore?: number; thumb?: string }
export interface HubStatus { enabled: boolean; isAdmin: boolean; adminsConfigured?: boolean; region?: string; keys: { tmdb: boolean; sportsdbOwnKey: boolean; supabase: boolean } }
export interface HubJob { id: number; job: string; trigger: string; startedAt?: string; finishedAt?: string; ok?: boolean; stats: Record<string, unknown>; error?: string }
export interface HubError { id: number; at?: string; job?: string; source: string; message: string; context: Record<string, unknown> }
export interface HubOverview { counts: { titles: number; openFilms: number; licensed: number; leagues: number; events: number; errors24h: number }; jobs: HubJob[]; errors: HubError[]; leagues: { id: string; name: string; sport?: string; enabled: boolean }[]; keys: HubStatus["keys"]; region: string }
export interface WebSearch {
  text: string;
  sources: { title: string; url: string }[];
  queries: string[];
  suggestionsHtml?: string;
}
export interface CatalogMeta {
  regions: { code: string; name: string; countries: string[] }[];
  countries: Record<string, { name: string; flag: string }>;
  languages: Record<string, string>;
  categories: Record<string, string>;
}
export interface PremiumEntry {
  id: string;
  name: string;
  country?: string;
  languages: string[];
  categories: string[];
  logoUrl?: string;
  website?: string;
}
export interface Facet {
  value: string;
  count: number;
}
export interface Facets {
  countries: Facet[];
  categories: Facet[];
  languages: Facet[];
  total: number;
}

let token = "";
let base = "";
let onUnauthorized: () => void = () => undefined;
export const setToken = (t: string) => {
  token = t;
};
/** Called when the server rejects the session (expired/revoked) so the UI can return to sign-in. */
export const setOnUnauthorized = (fn: () => void) => {
  onUnauthorized = fn;
};

// The session token lives in localStorage so TV and web sessions survive restarts. Any XSS could read it,
// so the app avoids injecting HTML and the API uses short-lived-by-revocation sessions (logout / password change revoke them).
const KEY = "receiver.token";
export const storedToken = (): string => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};
export const persistToken = (t: string) => {
  try {
    if (t) localStorage.setItem(KEY, t);
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable (private mode / TV sandbox): session lasts until reload */
  }
};
/** API origin for packaged TV builds (Tizen/webOS), where relative URLs do not reach the backend. */
export const setBase = (b: string) => {
  base = b.replace(/\/$/, "");
};

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(base + path, {
    ...init,
    // Only declare JSON when there is a body: a body-less POST/DELETE with a JSON content type is rejected by some servers.
    headers: { ...(init.body === undefined ? {} : { "content-type": "application/json" }), authorization: `Bearer ${token}`, ...init.headers },
  });
  if (res.status === 401 && token && !path.startsWith("/v1/auth/")) onUnauthorized();
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string; stage?: string; detail?: string };
    // Server start-up problems (503) carry a redacted hint such as "database: ECONNREFUSED"; show it so the owner can fix the setup.
    throw new Error(body.stage && body.detail ? `${body.error} (${body.stage}: ${body.detail})` : (body.error ?? `Request failed (${res.status})`));
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}
const json = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });

export interface YtVideo { id: string; title: string; channel: string; duration: string; views: string; published: string; live: boolean }
export interface YtFeed { categories: { id: string; label: string }[]; category: string; via: string; videos: YtVideo[] }

export const api = {
  register: (username: string, password: string) => call<{ token: string }>("/v1/auth/register", json("POST", { username, password })),
  login: (username: string, password: string) => call<{ token: string }>("/v1/auth/login", json("POST", { username, password })),
  logout: () => call<void>("/v1/auth/logout", json("POST")),
  me: () => call<{ id: string; username: string }>("/v1/me"),
  changePassword: (currentPassword: string, newPassword: string) => call<void>("/v1/auth/password", json("POST", { currentPassword, newPassword })),
  deleteAccount: (password: string) => call<void>("/v1/me", json("DELETE", { password })),
/** Loads every channel in pages of 2000 (a 10k list in one response can exceed serverless size/time limits). */
  channels: async (onPage?: (soFar: Channel[]) => void) => {
    const all: Channel[] = [];
    for (;;) {
      const page = await call<Channel[]>(`/v1/me/channels?limit=2000&offset=${all.length}`);
      all.push(...page);
      onPage?.([...all]);
      if (page.length < 2000) return all;
    }
  },
  addChannel: (c: { name: string; streamUrl: string; group?: string; groupName?: string }) => call<Channel>("/v1/me/channels", json("POST", c)),
  editChannel: (id: string, patch: Partial<Channel>) => call<Channel>(`/v1/me/channels/${id}`, json("PATCH", patch)),
  deleteChannel: (id: string) => call<void>(`/v1/me/channels/${id}`, json("DELETE")),
  deleteChannels: (ids: string[]) => call<{ deleted: number }>("/v1/me/channels/delete-many", json("POST", { ids })),
  reorderChannels: (ids: string[], start: number) => call<{ updated: number }>("/v1/me/channels/reorder", json("POST", { ids, start })),
  ytFeed: (cat: string) => call<YtFeed>(`/v1/youtube/feed?cat=${encodeURIComponent(cat)}`),
  ytSearch: (q: string) => call<{ query: string; videos: YtVideo[] }>(`/v1/youtube/search?q=${encodeURIComponent(q)}`),
  nilesat: () => call<{ groups: { id: string; label: string; count: number }[]; total: number }>("/v1/nilesat"),
  importNilesat: (groups: string[], removeDuplicates: boolean, keepIds: string[]) => call<NilesatResult>("/v1/me/channels/import-nilesat", json("POST", { groups, removeDuplicates, keepIds })),
  /** `url` is the stream's own address; `proxy` is a signed same-origin relay for streams browsers cannot reach directly. */
  stream: async (id: string) => {
    const r = await call<{ url: string; proxy: string }>(`/v1/me/channels/${id}/stream`);
    return { url: r.url, proxy: base + r.proxy };
  },
  /** Server-side inspection of the channel's real stream (HTTP, type, manifest, DRM, first media bytes). */
  diagnose: async (id: string) => {
    const d = await call<Diagnosis>(`/v1/me/channels/${id}/diagnose`, json("POST"));
    return { ...d, proxy: d.proxy && base + d.proxy };
  },
  /** Authorized alternates of the SAME channel that already passed a server probe. */
  findSource: async (id: string) => {
    const r = await call<{ tried: number; candidates: Candidate[] }>(`/v1/me/channels/${id}/find-source`, json("POST"));
    return { tried: r.tried, candidates: r.candidates.map((c) => ({ ...c, proxy: base + c.proxy, diagnosis: { ...c.diagnosis, proxy: base + c.diagnosis.proxy } })) };
  },
  explain: (id: string, body: { lang: string; cause?: string; outcome?: string; needs?: string; kind?: string; log?: string[] }) => call<{ text: string | null }>(`/v1/me/channels/${id}/explain`, json("POST", body)),
  importM3U: (content: string, name?: string) => call<{ imported: number }>("/v1/me/playlists/import", json("POST", { content, name, ownershipAttested: true })),
  importEpg: (content: string) => call<{ programmes: number }>("/v1/me/epg/import", json("POST", { content })),
  exportCatalogM3U: async (f: CatalogFilter) => {
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]);
    const res = await fetch(`${base}/v1/catalog/export.m3u?${qs}`, { headers: { authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return res.text();
  },
  exportM3U: async () => {
    const res = await fetch(`${base}/v1/me/playlists/export.m3u`, { headers: { authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`Export failed (${res.status})`);
    return res.text();
  },
  nowNext: () => call<NowNext>("/v1/epg/now-next"),
  grid: (from: Date, to: Date) => call<Grid>(`/v1/epg/grid?from=${from.toISOString()}&to=${to.toISOString()}`),
  search: (q: string) => call<{ id: string; score: number }[]>(`/v1/search?q=${encodeURIComponent(q)}`),
  recommendations: () => call<{ id: string; score: number }[]>("/v1/recommendations"),
  watch: (channelId: string, seconds: number) => call<void>("/v1/me/watch-events", json("POST", { channelId, seconds })),
  suggestions: () => call<Suggestion[]>("/v1/me/epg/suggestions"),
  sources: () => call<Source[]>("/v1/me/sources"),
  addSource: (s: { name: string; type: Source["type"]; url?: string; username?: string; password?: string }) =>
    call<Source>("/v1/me/sources", json("POST", { ...s, ownershipAttested: true })),
  editSource: (id: string, patch: { name?: string; enabled?: boolean }) => call<Source>(`/v1/me/sources/${id}`, json("PATCH", patch)),
  deleteSource: (id: string) => call<void>(`/v1/me/sources/${id}`, json("DELETE")),
  syncSource: (id: string) => call<{ added?: number; programmes?: number }>(`/v1/me/sources/${id}/sync`, json("POST")),
  catalog: async (f: CatalogFilter, offset = 0) => {
    const qs = new URLSearchParams({ offset: String(offset), limit: "50" });
    for (const [k, v] of Object.entries(f)) if (v) qs.set(k, v);
    const res = await fetch(`${base}/v1/catalog?${qs}`, { headers: { authorization: `Bearer ${token}` } });
    if (res.status === 401) onUnauthorized();
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return { items: (await res.json()) as CatalogEntry[], total: Number(res.headers.get("x-total-count") ?? 0) };
  },
  facets: () => call<Facets>("/v1/catalog/facets"),
  webSearch: (q: string, lang: "ar" | "en") => call<WebSearch>("/v1/ai/websearch", json("POST", { q, lang })),
  mcpInfo: () => call<{ endpoint: string; tokens: { id: number; label: string; autoSync: boolean; createdAt?: string; lastUsedAt?: string }[] }>("/v1/hub/mcp"),
  mcpCreateToken: (label: string) => call<{ token: string; info: { id: number; label: string } }>("/v1/hub/mcp/tokens", json("POST", { label })),
  mcpRevokeToken: (id: number) => call<void>(`/v1/hub/mcp/tokens/${id}`, json("DELETE")),
  mcpAutoSync: (id: number, autoSync: boolean) => call<void>(`/v1/hub/mcp/tokens/${id}`, json("PATCH", { autoSync })),
  hubStatus: () => call<HubStatus>("/v1/hub/status"),
  hubTitles: (f: { kind?: "movie" | "tv"; source?: "tmdb" | "archive" | "own"; q?: string; licensed?: boolean; offset?: number }) => {
    const qs = new URLSearchParams({ offset: String(f.offset ?? 0), limit: "40" });
    if (f.kind) qs.set("kind", f.kind); if (f.source) qs.set("source", f.source); if (f.q) qs.set("q", f.q); if (f.licensed) qs.set("licensed", "1");
    return call<{ items: HubTitle[]; total: number }>(`/v1/hub/titles?${qs}`);
  },
  hubTitle: (id: number) => call<HubTitle & { sources: HubPlaySource[] }>(`/v1/hub/titles/${id}`),
  hubMatches: (range: "upcoming" | "recent", league?: string) => call<HubMatch[]>(`/v1/hub/matches?range=${range}${league ? `&league=${encodeURIComponent(league)}` : ""}`),
  hubLeagues: () => call<{ id: string; name: string; sport?: string }[]>("/v1/hub/leagues"),
  hubAdminOverview: () => call<HubOverview>("/v1/hub/admin/overview"),
  hubAdminAddOwn: (f: Record<string, unknown>) => call<HubTitle>("/v1/hub/admin/own-titles", json("POST", { ...f, rightsAttested: true })),
  hubAdminDeleteTitle: (id: number) => call<void>(`/v1/hub/admin/titles/${id}`, json("DELETE")),
  hubAdminSync: (job: "tmdb" | "sports" | "archive") => call<Record<string, unknown>>("/v1/hub/admin/sync", json("POST", { job })),
  hubAdminSearchTmdb: (q: string) => call<{ tmdbId: number; kind: "movie" | "tv"; title: string; releaseDate?: string; posterPath?: string }[]>(`/v1/hub/admin/tmdb/search?q=${encodeURIComponent(q)}`),
  hubAdminAddTitle: (kind: "movie" | "tv", tmdbId: number) => call<HubTitle>("/v1/hub/admin/titles", json("POST", { kind, tmdbId })),
  hubAdminSources: (titleId: number) => call<HubAdminSource[]>(`/v1/hub/admin/titles/${titleId}/sources`),
  hubAdminAddSource: (titleId: number, s: Record<string, unknown>) => call<HubAdminSource>(`/v1/hub/admin/titles/${titleId}/sources`, json("POST", s)),
  hubAdminToggleSource: (id: number, enabled: boolean) => call<void>(`/v1/hub/admin/sources/${id}`, json("PATCH", { enabled })),
  hubAdminDeleteSource: (id: number) => call<void>(`/v1/hub/admin/sources/${id}`, json("DELETE")),
  hubAdminAddLeague: (id: string) => call<{ id: string; name: string }>("/v1/hub/admin/leagues", json("POST", { id })),
  hubAdminRemoveLeague: (id: string) => call<void>(`/v1/hub/admin/leagues/${id}`, json("DELETE")),
  catalogMeta: () => call<CatalogMeta>("/v1/catalog/meta"),
  subtitleLive: (channelId: string, after?: number, prev?: string, to: "ar" | "en" = "ar") => call<{ text: string; seq?: number; duration?: number; wait?: number }>(`/v1/me/channels/${channelId}/subtitle-live`, json("POST", { after, prev, to })),
  subtitle: (audio: string, mime: string, to: "ar" | "en" = "ar") => call<{ text: string }>("/v1/ai/subtitle", json("POST", { audio, mime, to })),
  stats: () => call<{ channels: number; sources: number; catalog: number }>("/v1/me/stats"),
  syncStatus: () => call<{ running: boolean; channels: number; lastSync: { at: string; channels: number; streams: number; premium: number } | null }>("/v1/catalog/sync"),
  syncNow: () => call<{ channels: number; streams: number; premium: number }>("/v1/catalog/sync", json("POST")),
  premium: async (f: CatalogFilter, offset = 0) => {
    const qs = new URLSearchParams({ offset: String(offset), limit: "50" });
    for (const [k, v] of Object.entries(f)) if (v) qs.set(k, v);
    const res = await fetch(`${base}/v1/premium?${qs}`, { headers: { authorization: `Bearer ${token}` } });
    if (res.status === 401) onUnauthorized();
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return { items: (await res.json()) as PremiumEntry[], total: Number(res.headers.get("x-total-count") ?? 0) };
  },
  premiumFacets: () => call<Facets>("/v1/premium/facets"),
  premiumMatches: (id: string) => call<{ channelId: string; confidence: number }[]>(`/v1/premium/${encodeURIComponent(id)}/matches`),
  premiumLink: (id: string, channelId: string) => call<Channel>(`/v1/premium/${encodeURIComponent(id)}/link`, json("POST", { channelId })),
  premiumUnlink: (channelId: string) => call<void>(`/v1/premium/link/${channelId}`, json("DELETE")),
  aiSummary: (channelId: string, lang: string) => call<{ summary: string; ai: boolean }>(`/v1/ai/channels/${channelId}/summary`, json("POST", { lang })),
  aiTranslate: (text: string, to: string) => call<{ text: string }>("/v1/ai/translate", json("POST", { text, to })),
  similar: (channelId: string) => call<{ id: string; score: number }[]>(`/v1/me/channels/${channelId}/similar`),
  importCatalog: (f: CatalogFilter, name?: string, limit = 20000) => call<{ added: number; skipped: number }>("/v1/catalog/import", json("POST", { ...f, name, limit })),
  addFromCatalog: (id: string) => call<Channel>(`/v1/catalog/${encodeURIComponent(id)}/add`, json("POST")),
  clearHistory: () => call<void>("/v1/me/watch-events", json("DELETE")),
};
