# Pre-rendering (static generation) with React Router

**In one line:** run the React app once while building, save the HTML, and serve files instead of running a server.

Three ways to serve a React page:

| | When HTML is made | Needs a server | Good for |
|---|---|---|---|
| Single-page app | in the visitor's browser | no | apps behind a login |
| Server rendering | on every request | yes | pages that differ per visitor |
| **Pre-rendering** | once, while building | no | pages that are the same for everyone |

These results only change when the analysis is rerun, so the third fits.

**In React Router's framework mode:** each route file can export a `loader`, a function that fetches its data. Normally it runs on a server per request. With `ssr: false` and `prerender` switched on, it runs during the build instead. The build writes `/trends/index.html` (the page) and `/trends.data` (its data, for moving between pages without a reload).

**Hydration:** after the HTML appears, React attaches to it and makes it interactive. The first render in the browser must match the saved HTML exactly. So anything only the browser knows (the theme, `?pair=` in the address) is read just *after* that first render.

**The catch:** data is as old as the last build.

## How this project uses it

- Settings in `site/react-router.config.ts`; loaders in `site/app/routes/`.
- The chart pages are readable before JavaScript arrives, and even without it. A browser test checks that.
- Cloudflare only serves files, which is free and has nothing to crash.
