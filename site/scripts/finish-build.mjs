// Small jobs after `react-router build`.
import { copyFile, rm } from "node:fs/promises";

const out = new URL("../build/client/", import.meta.url);

// Cloudflare looks for /404.html; pre-rendering writes /404/index.html.
await copyFile(new URL("404/index.html", out), new URL("404.html", out));
await rm(new URL("404", out), { recursive: true });

// An empty page React Router adds for addresses that weren't pre-rendered.
// Every page here is, and unknown addresses should be a real 404 instead.
await rm(new URL("__spa-fallback.html", out), { force: true });
