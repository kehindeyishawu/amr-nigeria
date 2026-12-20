import { Link, NavLink } from "react-router";
import { ThemeToggle } from "./ThemeToggle";

const pages = [
  ["/resistance", "Resistance"],
  ["/trends", "Trends"],
  ["/comparison", "Comparison"],
  ["/gaps", "Gaps"],
  ["/methods", "Methods"],
] as const;

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-1 px-5 py-3">
        <Link to="/" className="mr-auto py-1 font-display sm:text-lg font-bold">
          Antibiotic resistance in Nigeria
        </Link>
        <nav aria-label="Main" className="order-last w-full md:order-none md:w-auto">
          <ul className="-mx-1.5 flex flex-wrap sm:-mx-2">
            {pages.map(([to, label]) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    `block border-b-2 px-1.5 py-1.5 text-sm sm:px-2 sm:text-[0.95rem] hover:text-link ${
                      isActive ? "border-nigeria font-semibold" : "border-transparent text-muted"
                    }`
                  }
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
