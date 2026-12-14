import type { Lang } from "./i18n";

const KEY = "receiver.lang";

/** Arabic is the default; the user's last choice is remembered on this device. */
export function initialLang(): Lang {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "en" || v === "ar") return v;
  } catch { /* storage blocked */ }
  return "ar";
}

/** Remember the language and set the page direction, so every screen (sign-in included) reads right-to-left in Arabic. */
export function applyLang(lang: Lang) {
  try { localStorage.setItem(KEY, lang); } catch { /* storage blocked */ }
  const el = document.documentElement;
  el.lang = lang;
  el.dir = lang === "ar" ? "rtl" : "ltr";
}
