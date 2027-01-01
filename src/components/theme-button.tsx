"use client";

import { Check, Monitor, Moon, Palette, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Theme = "claro" | "oscuro" | "auto";
const KEY = "tema";
const OPTIONS: { value: Theme; label: string; Icon: typeof Sun }[] = [
  { value: "claro", label: "Claro", Icon: Sun },
  { value: "oscuro", label: "Oscuro", Icon: Moon },
  { value: "auto", label: "Como mi celular", Icon: Monitor },
];

/** Aplica el tema en <html>. El mismo cálculo corre antes de pintar (ver THEME_SCRIPT en layout). */
function apply(theme: Theme) {
  const dark = theme === "oscuro" || (theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b1220" : "#ea580c");
}

const read = (): Theme => {
  const t = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
  return t === "claro" || t === "oscuro" ? t : "auto";
};

/** Botón de paleta en la cabecera: elige tema claro, oscuro o el del celular. */
export function ThemeButton() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>("auto");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = read();
    setTheme(t); // eslint-disable-line react-hooks/set-state-in-effect -- leer localStorage solo en el navegador
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => read() === "auto" && apply("auto");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  function choose(t: Theme) {
    localStorage.setItem(KEY, t);
    setTheme(t);
    apply(t);
    setOpen(false);
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Cambiar tema"
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
      >
        <Palette className="h-5 w-5" aria-hidden />
      </button>
      {open && (
        <ul role="menu" className="absolute right-0 z-30 mt-2 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1 shadow-xl">
          {OPTIONS.map(({ value, label, Icon }) => (
            <li key={value}>
              <button
                type="button"
                role="menuitemradio"
                aria-checked={theme === value}
                onClick={() => choose(value)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium ${theme === value ? "bg-orange-50 text-orange-800" : "text-slate-700 hover:bg-slate-100"}`}
              >
                <Icon className="h-4.5 w-4.5" aria-hidden />
                <span className="flex-1">{label}</span>
                {theme === value && <Check className="h-4 w-4" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
