import { join, normalize } from "node:path";

const ROOT = process.cwd();
const PORT = Number(Bun.env.PORT || 3000);
const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/health") {
      return json({ ok: true, service: "akosh-market-api", status: "starting" });
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ error: "API hali ulanmagan. Backend keyingi bosqichda to‘ldiriladi." }, 501);
    }

    let pathname = decodeURIComponent(url.pathname);
    if (pathname === "/") pathname = "/index.html";
    const safePath = normalize(pathname).replace(/^([/\\])+/, "");
    const filePath = join(ROOT, safePath);
    if (!filePath.startsWith(ROOT)) return new Response("Forbidden", { status: 403 });

    const file = Bun.file(filePath);
    if (await file.exists()) {
      const ext = filePath.slice(filePath.lastIndexOf("."));
      return new Response(file, {
        headers: {
          "Content-Type": MIME[ext] || "application/octet-stream",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    // Frontend uses hash routing; unknown page paths should load the SPA shell.
    const index = Bun.file(join(ROOT, "index.html"));
    if (await index.exists()) {
      return new Response(index, { headers: { "Content-Type": MIME[".html"] } });
    }
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`AKOSH MARKET server listening on :${PORT}`);
