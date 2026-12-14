import { useEffect, useState } from "react";
import { api, type NilesatResult } from "./api";
import type { Lang } from "./i18n";

/** Adds every free-to-air Nilesat channel that has a free public stream, grouped and in order. Nothing is added until the viewer presses the button. */
export function NilesatPanel({ lang, onClose, onDone }: { lang: Lang; onClose: () => void; onDone: (sourceId?: string) => Promise<unknown> | void }) {
  const L = (ar: string, en: string) => (lang === "ar" ? ar : en);
  const [groups, setGroups] = useState<{ id: string; label: string; count: number }[]>([]);
  const [total, setTotal] = useState(0);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<NilesatResult | null>(null);
  useEffect(() => {
    void api.nilesat().then((r) => { setGroups(r.groups); setTotal(r.total); setPicked(new Set(r.groups.map((g) => g.id))); }).catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const run = async () => {
    setBusy(true); setError("");
    try {
      const r = await api.importNilesat([...picked]);
      setResult(r);
      await onDone(r.sourceId);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  const count = groups.filter((g) => picked.has(g.id)).reduce((n, g) => n + g.count, 0);
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={L("قنوات النايل سات", "Nilesat channels")} onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="modal-card nilesat">
        <header className="modal-head">
          <h2>📡 {L("قنوات النايل سات المجانية", "Free Nilesat channels")}</h2>
          <button className="ghost" onClick={onClose} disabled={busy} aria-label={L("إغلاق", "Close")}>✕</button>
        </header>
        {!result ? (
          <>
            <p>{L(`على مدار النايل سات (7° غربًا) ${total.toLocaleString()} قناة تلفزيونية غير مشفرة. تُضاف منها كل قناة لها بثّ مجاني منشور في الدليل المفتوح، مرتبةً بحسب مجموعتها، في قسم مستقل باسم «النايل سات».`, `${total.toLocaleString()} free-to-air TV channels sit at the Nilesat position (7°W). Each one with a free public stream in the open directory is added, grouped and in order, under its own "Nilesat" section.`)}</p>
            <p className="cleanup-note">{L("القنوات المشفرة لا تُضاف (مثل beIN وOSN وباقات الاشتراك). وقنوات أون سبورت وأون سبورت ماكس وأون سبورت بلس غير مشفرة على النايل سات، فهي ضمن مجموعة الرياضة.", "Encrypted channels are not added (beIN, OSN and other subscription packages). ON Sport, ON Sport Max and ON Sport Plus are free-to-air on Nilesat, so they are in the Sports group.")}</p>
            <ul className="nilesat-groups">
              {groups.map((g) => (
                <li key={g.id}><label className="switch"><input type="checkbox" checked={picked.has(g.id)} disabled={busy} onChange={() => toggle(g.id)} /> <span>{g.label}</span> <small>{g.count}</small></label></li>
              ))}
            </ul>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="modal-actions">
              <button className="primary" disabled={busy || !picked.size} onClick={() => void run()}>{busy ? L("جارٍ التحميل…", "Loading…") : L(`حمّل القنوات (${count.toLocaleString()})`, `Load channels (${count.toLocaleString()})`)}</button>
              <button onClick={onClose} disabled={busy}>{L("إلغاء", "Cancel")}</button>
            </div>
          </>
        ) : (
          <>
            <div className="cleanup-stats">
              <div className="ok"><b>{result.added.toLocaleString()}</b><small>{L("قناة أُضيفت", "added")}</small></div>
              <div><b>{result.already.toLocaleString()}</b><small>{L("موجودة عندك من قبل", "already in your list")}</small></div>
              <div className="warn"><b>{result.missing.toLocaleString()}</b><small>{L("لا بثّ مجانيًا لها", "no free stream")}</small></div>
              <div><b>{result.total.toLocaleString()}</b><small>{L("قناة في المجموعات المختارة", "in chosen groups")}</small></div>
            </div>
            <ul className="nilesat-result">
              {result.groups.map((g) => (
                <li key={g.id}>
                  <strong>{g.label}</strong> <small>{L(`أُضيفت ${g.added} · موجودة ${g.already} · بلا بثّ ${g.missing.length}`, `added ${g.added} · had ${g.already} · no stream ${g.missing.length}`)}</small>
                  {g.missing.length > 0 && <details><summary>{L("القنوات التي لم يُعثر لها على بثّ مجاني", "Channels with no free stream")}</summary><p dir="auto">{g.missing.join("، ")}</p></details>}
                </li>
              ))}
            </ul>
            <div className="modal-actions"><button className="primary" onClick={onClose}>{L("تم", "Done")}</button></div>
          </>
        )}
      </div>
    </div>
  );
}
