import { useEffect, useState } from "react";
import { api, persistToken, setToken } from "./api";
import type { Lang } from "./i18n";
import { applyLang, initialLang } from "./lang";

const TEXT = {
  ar: {
    tagline: "كل قنواتك المباشرة في مكان واحد",
    username: "اسم المستخدم", password: "كلمة المرور", newPassword: "كلمة مرور جديدة (10 أحرف على الأقل)",
    signIn: "تسجيل الدخول", register: "إنشاء الحساب", busy: "لحظة…",
    toRegister: "مستخدم جديد؟ أنشئ حسابًا", toLogin: "لديك حساب؟ سجّل الدخول",
    hint: "كلمة المرور 10 أحرف على الأقل.", other: "English",
  },
  en: {
    tagline: "All your live channels in one place",
    username: "Username", password: "Password", newPassword: "New password (min 10 characters)",
    signIn: "Sign in", register: "Create account", busy: "One moment…",
    toRegister: "New here? Create an account", toLogin: "Have an account? Sign in",
    hint: "Password: at least 10 characters.", other: "العربية",
  },
} as const;

export function SignIn({ onDone }: { onDone: () => void }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const s = TEXT[lang];
  useEffect(() => applyLang(lang), [lang]);

  const submit = async (e: { preventDefault(): void }) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { token } = await (mode === "login" ? api.login : api.register)(username, password);
      setToken(token);
      persistToken(token);
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
      <div className="auth-glow" aria-hidden="true" />
      <main className="login">
        <button type="button" className="auth-lang" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>{s.other}</button>
        <div className="brand-mark big" aria-hidden="true"><span /></div>
        <h1>Smart Receiver</h1>
        <p className="auth-tagline">{s.tagline}</p>
        <form onSubmit={submit}>
          <label className="field">
            <span>{s.username}</span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required dir="auto" />
          </label>
          <label className="field">
            <span>{mode === "login" ? s.password : s.newPassword}</span>
            <input
              type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr"
              autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "register" ? 10 : 1} required
            />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary" disabled={busy}>{busy ? s.busy : mode === "login" ? s.signIn : s.register}</button>
        </form>
        <button type="button" className="link" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
          {mode === "login" ? s.toRegister : s.toLogin}
        </button>
        {mode === "register" && <small>{s.hint}</small>}
      </main>
    </div>
  );
}
