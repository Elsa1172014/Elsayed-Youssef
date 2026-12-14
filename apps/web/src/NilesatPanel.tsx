import { useEffect, useState } from "react";
import { api, type NilesatResult } from "./api";
import type { Lang } from "./i18n";

/** Adds every free-to-air Nilesat channel that has a free public stream, grouped and in order. Nothing is added until the viewer presses the button. */
export function NilesatPanel({ lang, favs, onClose, onDone, onCleanup }: { lang: Lang; favs: string[]; onClose: () => void; onDone: (sourceId?: string) => Promise<unknown> | void; onCleanup: () => void }) {
  const L = (ar: string, en: string) => (lang === "ar" ? ar : en);
  const [groups, setGroups] = useState<{ id: string; label: string; count: number }[]>([]);
  const [total, setTotal] = useState(0);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [dupes, setDupes] = useState(true);
  const [error, setError] = useState("");
  const [result, setResult] = useState<NilesatResult | null>(null);
  useEffect(() => {
    void api.nilesat().then((r) => { setGroups(r.groups); setTotal(r.total); setPicked(new Set(r.groups.map((g) => g.id))); }).catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const run = async () => {
    if (dupes && !window.confirm(L("سأحذف من قائمتك النسخ المكررة من قنوات النايل سات، وأُبقي نسخة واحدة من كل قناة (المفضلة إن وُجدت). هل تتابع؟", "I will delete the duplicate copies of these Nilesat channels from your list and keep one copy of each (your favourite where there is one). Continue?"))) return;
    setBusy(true); setError("");
    try {
      const r = await api.importNilesat([...picked], dupes, favs);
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
            <p className="cleanup-note">{L("تُوضع هذه القنوات في مقدمة قائمتك وفي القنوات العربية بهذا الترتيب: مجموعة MBC، ثم الأفلام والدراما، ثم الرياضة، ثم القنوات المصرية، ثم الباقي. القنوات الموجودة عندك من قبل يُعاد ترتيبها ولا تُكرَّر.", "These channels go to the top of your list and of Arabic channels in this order: MBC, then films and drama, sports, Egyptian channels, then the rest. Channels you already have are re-ordered, not added twice.")}</p>
            <p className="cleanup-note">{L("القنوات المشفرة لا تُضاف (مثل beIN وOSN وباقات الاشتراك). وقنوات أون سبورت وأون سبورت ماكس وأون سبورت بلس غير مشفرة على النايل سات، فهي ضمن مجموعة الرياضة.", "Encrypted channels are not added (beIN, OSN and other subscription packages). ON Sport, ON Sport Max and ON Sport Plus are free-to-air on Nilesat, so they are in the Sports group.")}</p>
            <ul className="nilesat-groups">
              {groups.map((g) => (
                <li key={g.id}><label className="switch"><input type="checkbox" checked={picked.has(g.id)} disabled={busy} onChange={() => toggle(g.id)} /> <span>{g.label}</span> <small>{g.count}</small></label></li>
              ))}
            </ul>
            <label className="switch big"><input type="checkbox" checked={dupes} disabled={busy} onChange={(e) => setDupes(e.target.checked)} /> <span>{L("احذف النسخ المكررة من هذه القنوات", "Delete duplicate copies of these channels")}</span></label>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="modal-actions">
              <button className="primary" disabled={busy || !picked.size} onClick={() => void run()}>{busy ? L("جارٍ التحميل…", "Loading…") : L(`حمّل ورتّب القنوات (${count.toLocaleString()})`, `Load channels (${count.toLocaleString()})`)}</button>
              <button onClick={onClose} disabled={busy}>{L("إلغاء", "Cancel")}</button>
            </div>
          </>
        ) : (
          <>
            <div className="cleanup-stats">
              <div className="ok"><b>{result.added.toLocaleString()}</b><small>{L("قناة أُضيفت", "added")}</small></div>
              <div><b>{result.already.toLocaleString()}</b><small>{L("موجودة وأُعيد ترتيبها", "already there, re-ordered")}</small></div>
              <div><b>{result.removed.toLocaleString()}</b><small>{L("نسخة مكررة حُذفت", "duplicates deleted")}</small></div>
              <div className="warn"><b>{result.missing.toLocaleString()}</b><small>{L("لا بثّ مجانيًا لها", "no free stream")}</small></div>
              <div><b>{result.total.toLocaleString()}</b><small>{L("قناة في المجموعات المختارة", "in chosen groups")}</small></div>
            </div>
            <ul className="nilesat-result">
              {result.groups.map((g) => (
                <li key={g.id}>
                  <strong>{g.label}</strong> <small>{L(`أُضيفت ${g.added} · موجودة ${g.already} · مكررات حُذفت ${g.removed} · بلا بثّ ${g.missing.length}`, `added ${g.added} · had ${g.already} · duplicates deleted ${g.removed} · no stream ${g.missing.length}`)}</small>
                  {g.missing.length > 0 && <details><summary>{L("القنوات التي لم يُعثر لها على بثّ مجاني", "Channels with no free stream")}</summary><p dir="auto">{g.missing.join("، ")}</p></details>}
                </li>
              ))}
            </ul>
            <div className="modal-actions"><button className="primary" onClick={onClose}>{L("تم", "Done")}</button><button onClick={onCleanup}>{L("نظّف بقية المكررات في قائمتي", "Clean other duplicates in my list")}</button></div>
          </>
        )}
      </div>
    </div>
  );
}
