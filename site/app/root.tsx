import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import type { Route } from "./+types/root";
import "./app.css";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
];

// Runs before the page is painted, so a dark-theme visitor never sees a white
// flash. Until someone uses the toggle, the site follows the system setting.
const themeScript = `(function(){var d=document.documentElement,q=matchMedia("(prefers-color-scheme: dark)");
function s(){var t;try{t=localStorage.getItem("theme")}catch(e){}d.dataset.theme=t||(q.matches?"dark":"light")}
s();q.addEventListener("change",s)})()`;

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the script above adds data-theme before React starts.
    <html lang="en-GB" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <Meta />
        <Links />
      </head>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only z-20 rounded bg-surface px-4 py-2 focus:not-sr-only focus:absolute focus:left-4 focus:top-3"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-5 outline-none">
          {children}
        </main>
        <SiteFooter />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

/** Shown if a page crashes in the browser. Unknown addresses use not-found.tsx. */
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : import.meta.env.DEV && error instanceof Error
      ? error.message
      : "Reload the page to try again.";
  return (
    <div className="py-20">
      <h1 className="text-4xl font-bold">This page could not be shown</h1>
      <p className="mt-4 text-muted">{detail}</p>
    </div>
  );
}
