"use client";
import { useEffect, useSyncExternalStore } from "react";
import { Icon } from "./icons";

// Light, Dark or Auto (follow the device). The choice is kept on this device in localStorage and applied as
// <html data-theme>; THEME_SCRIPT applies it before first paint so the page never flashes the wrong theme.
export type ThemePref = "light" | "dark" | "auto";
const KEY = "susu-theme";
const BAR = { light: "#f2f2f7", dark: "#000000" };

export const THEME_SCRIPT = `try{var t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

const listeners = new Set<() => void>();
const media = () => window.matchMedia("(prefers-color-scheme: dark)");

function read(): ThemePref {
  try {
    const t = localStorage.getItem(KEY);
    return t === "light" || t === "dark" ? t : "auto";
  } catch {
    return "auto";
  }
}
function effective(pref: ThemePref): "light" | "dark" {
  return pref === "auto" ? (media().matches ? "dark" : "light") : pref;
}
/** Keep the phone's status bar / browser chrome the same colour as the app. */
function syncMeta(pref: ThemePref) {
  const c = BAR[effective(pref)];
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => (m.content = c));
}
export function setTheme(pref: ThemePref) {
  try {
    if (pref === "auto") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, pref);
  } catch { /* private mode: still applies for this visit */ }
  const root = document.documentElement;
  if (pref === "auto") delete root.dataset.theme;
  else root.dataset.theme = pref;
  syncMeta(pref);
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  const m = media();
  m.addEventListener("change", l);
  return () => { listeners.delete(l); m.removeEventListener("change", l); };
}

export function useTheme() {
  const pref = useSyncExternalStore(subscribe, read, () => "auto" as ThemePref);
  const dark = useSyncExternalStore(subscribe, () => effective(read()) === "dark", () => false);
  return { pref, dark };
}

/** Mounted once in the root layout: keeps theme-color right, including when Auto follows the device at sunset. */
export function ThemeSync() {
  const { pref, dark } = useTheme();
  useEffect(() => syncMeta(pref), [pref, dark]);
  return null;
}

const OPTIONS: [ThemePref, string, "sun" | "moon" | "contrast"][] = [["light", "Light", "sun"], ["dark", "Dark", "moon"], ["auto", "Auto", "contrast"]];

/** iOS-style segmented control: Light / Dark / Auto. */
export function ThemePicker({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const { pref } = useTheme();
  return (
    <div className={`seg ${className}`} role="group" aria-label="Appearance">
      {OPTIONS.map(([v, label, icon]) => (
        <button key={v} type="button" aria-pressed={pref === v} onClick={() => setTheme(v)}
          title={label} aria-label={compact ? label : undefined}
          className={`inline-flex items-center justify-center gap-1.5 [&_svg]:size-4 ${compact ? "px-1.5 text-xs" : ""}`}>
          <Icon name={icon} />{label}
        </button>
      ))}
    </div>
  );
}

/** One-tap switch for the top bar: flips between light and dark. */
export function ThemeToggle() {
  const { dark } = useTheme();
  return (
    <button type="button" onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"}
      className="grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-fill text-brand-ink transition-opacity active:opacity-60 [&_svg]:size-5">
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
}
