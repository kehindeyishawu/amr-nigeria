import { useEffect, useState } from "react";

export function ThemeToggle() {
  // Unknown until the browser runs: the pre-rendered HTML can't know the theme.
  const [theme, setTheme] = useState<string>();

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setTheme(root.dataset.theme);
    read();
    // Also follows changes made by the system setting (see root.tsx).
    const observer = new MutationObserver(read);
    observer.observe(root, { attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Storage can be blocked; the theme still changes for this visit.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={theme === "dark"}
      className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-sm hover:border-link"
    >
      Dark<span className="sr-only sm:not-sr-only"> theme</span>
      <span
        aria-hidden="true"
        className={`ml-2 inline-block size-2.5 rounded-full border border-current ${theme === "dark" ? "bg-current" : ""}`}
      />
    </button>
  );
}
